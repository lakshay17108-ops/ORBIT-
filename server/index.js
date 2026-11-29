import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';

const { MONGODB_URI, JWT_SECRET } = process.env;
const PORT = Number(process.env.PORT || 5000);

if (!MONGODB_URI) throw new Error('MONGODB_URI is required.');
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.');
}
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error('PORT must be a valid TCP port number.');
}

const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true, select: false },
});

const stateSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
});

const UserAccount = mongoose.model('UserAccount', userSchema);
const AppStateDocument = mongoose.model('AppState', stateSchema);

const demoAccounts = [
  { id: 'u1', name: 'Alice Chen', email: 'alice@demo.com' },
  { id: 'u2', name: 'Bob Kim', email: 'bob@demo.com' },
  { id: 'u3', name: 'Carol Davis', email: 'carol@demo.com' },
  { id: 'u4', name: 'David Park', email: 'david@demo.com' },
];

async function seedDemoAccounts() {
  for (const account of demoAccounts) {
    if (!(await UserAccount.exists({ email: account.email }))) {
      await UserAccount.create({
        ...account,
        passwordHash: await bcrypt.hash('demo123', 10),
      });
    }
  }
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function signToken(user) {
  return jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: '7d' });
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
    return res.status(400).json({ error: 'Provide a name, valid email, and password of at least 6 characters.' });
  }

  if (await UserAccount.exists({ email })) {
    return res.status(409).json({ error: 'An account with that email already exists.' });
  }

  const user = await UserAccount.create({
    id: randomUUID(),
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
  });

  return res.status(201).json({ user: publicUser(user), token: signToken(user) });
}));

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const user = await UserAccount.findOne({ email }).select('+passwordHash');

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  return res.json({ user: publicUser(user), token: signToken(user) });
}));

app.use('/api/state', asyncRoute(async (req, res, next) => {
  const authorization = req.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';

  if (!token) return res.status(401).json({ error: 'Authentication required.' });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await UserAccount.findOne({ id: payload.sub });
    if (!user) return res.status(401).json({ error: 'Authentication required.' });
    req.user = user;
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    return next(error);
  }
}));

app.get('/api/state', asyncRoute(async (req, res) => {
  const document = await AppStateDocument.findOne({ key: 'main' }).lean();
  return res.json({ state: document?.data ?? null, user: publicUser(req.user) });
}));

app.put('/api/state', asyncRoute(async (req, res) => {
  const incoming = req.body?.state;
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    return res.status(400).json({ error: 'A valid app state object is required.' });
  }

  const data = { ...incoming, currentUser: null, currentWorkspace: null };
  if (Array.isArray(data.users)) {
    data.users = data.users.map(({ id, name, email, avatar }) => ({ id, name, email, avatar }));
  }

  await AppStateDocument.updateOne(
    { key: 'main' },
    { $set: { data } },
    { upsert: true }
  );
  return res.json({ ok: true });
}));

app.use((error, _req, res, _next) => {
  console.error(error);
  return res.status(500).json({ error: 'An unexpected server error occurred.' });
});

await mongoose.connect(MONGODB_URI);
await seedDemoAccounts();
app.listen(PORT, () => {
  console.log(`ProjectFlow API listening on port ${PORT}`);
});
