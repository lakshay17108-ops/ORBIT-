# ProjectFlow

## Run locally

1. Install Node.js 18 or newer and start a local MongoDB server, or use a MongoDB Atlas connection string.
2. Run `npm install`.
3. Copy `.env.example` to `.env`, set `MONGODB_URI`, and set `JWT_SECRET` to a private, random value of at least 32 characters. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. In one terminal run `npm run server`.
5. In another terminal run `npm run dev`.

The Vite development server forwards `/api` requests to the Express API on port 5000. The API seeds the four demo accounts on first start; each uses the password `demo123`.

## Data storage

Passwords are hashed before they are stored. Authenticated app data is saved in MongoDB, and the browser keeps only the authentication token rather than an app-state copy.

To keep the existing frontend behavior intact, this starter stores the app's shared state as one MongoDB document. It is suitable for local development and demos, not a production multi-tenant deployment: all authenticated users can access that shared state. Before exposing this app to real users, split data into workspace-scoped collections and enforce workspace membership and role authorization in the API.

The MongoDB driver uses its defaults for connection pooling. Watch MongoDB connection counts and request latency under your expected workload before changing pool settings. Because the app currently sends whole-state snapshots, concurrent edits can overwrite each other.
