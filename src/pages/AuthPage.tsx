import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  CheckCircle2,
  Users,
  BarChart3,
  Zap,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

type AuthTab = 'signin' | 'register';

interface DemoUser {
  name: string;
  email: string;
  password: string;
  role: string;
  roleColor: string;
}

const DEMO_USERS: DemoUser[] = [
  { name: 'Alice Chen', email: 'alice@demo.com', password: 'demo123', role: 'Admin', roleColor: 'bg-purple-100 text-purple-700' },
  { name: 'Bob Kim', email: 'bob@demo.com', password: 'demo123', role: 'Project Manager', roleColor: 'bg-blue-100 text-blue-700' },
  { name: 'Carol Davis', email: 'carol@demo.com', password: 'demo123', role: 'Team Member', roleColor: 'bg-green-100 text-green-700' },
  { name: 'David Park', email: 'david@demo.com', password: 'demo123', role: 'Team Member', roleColor: 'bg-green-100 text-green-700' },
];

const FEATURES = [
  { icon: FolderKanban, text: 'Manage projects with Kanban & Gantt boards' },
  { icon: Users, text: 'Collaborate with your entire team in real-time' },
  { icon: BarChart3, text: 'Track progress with powerful analytics' },
  { icon: Zap, text: 'Stay on top of deadlines with smart reminders' },
];

export default function AuthPage() {
  const navigate = useNavigate();
  const { login, register } = useApp();

  const [tab, setTab] = useState<AuthTab>('signin');

  // Sign In state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signInShowPw, setSignInShowPw] = useState(false);
  const [signInError, setSignInError] = useState('');
  const [signInLoading, setSignInLoading] = useState(false);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regShowPw, setRegShowPw] = useState(false);
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignInError('');
    if (!signInEmail.trim()) { setSignInError('Email is required.'); return; }
    if (!signInPassword) { setSignInError('Password is required.'); return; }
    setSignInLoading(true);
    try {
      const ok = await login(signInEmail.trim(), signInPassword);
      if (ok) {
        navigate('/dashboard');
      } else {
        setSignInError('Invalid email or password. Try the demo accounts below!');
      }
    } catch (error) {
      setSignInError(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setSignInLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (!regName.trim()) { setRegError('Name is required.'); return; }
    if (!regEmail.trim()) { setRegError('Email is required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail)) { setRegError('Enter a valid email address.'); return; }
    if (regPassword.length < 6) { setRegError('Password must be at least 6 characters.'); return; }
    if (regPassword !== regConfirm) { setRegError('Passwords do not match.'); return; }
    setRegLoading(true);
    try {
      const ok = await register(regName.trim(), regEmail.trim(), regPassword);
      if (ok) {
        navigate('/workspace-setup');
      } else {
        setRegError('An account with that email already exists.');
      }
    } catch (error) {
      setRegError(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setRegLoading(false);
    }
  };

  const handleDemoLogin = async (user: DemoUser) => {
    setSignInError('');
    setSignInLoading(true);
    try {
      const ok = await login(user.email, user.password);
      if (ok) navigate('/dashboard');
      else setSignInError('Demo login failed. Please refresh and try again.');
    } catch (error) {
      setSignInError(error instanceof Error ? error.message : 'Something went wrong.');
    } finally {
      setSignInLoading(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen flex">
      {/* ── Left branding panel ─────────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-800 flex-col justify-between p-12 text-white">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <FolderKanban className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight">ProjectFlow</span>
        </div>

        {/* Hero text */}
        <div>
          <h1 className="text-4xl font-bold leading-tight mb-4">
            Bring your team's<br />work together
          </h1>
          <p className="text-blue-200 text-lg mb-10">
            The all-in-one project management platform for modern teams.
          </p>

          {/* Feature list */}
          <ul className="space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <div className="w-8 h-8 bg-white/15 rounded-lg flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <span className="text-blue-100">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <p className="text-blue-300 text-sm">© 2024 ProjectFlow. Built for teams that ship.</p>
      </div>

      {/* ── Right form panel ────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col justify-center items-center bg-slate-50 p-6 sm:p-10">
        {/* Mobile logo */}
        <div className="flex lg:hidden items-center gap-2 mb-8">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <FolderKanban className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-slate-800">ProjectFlow</span>
        </div>

        <div className="w-full max-w-md">
          {/* Tabs */}
          <div className="flex bg-white border border-slate-200 rounded-xl p-1 mb-6">
            <button
              onClick={() => { setTab('signin'); setSignInError(''); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                tab === 'signin'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </button>
            <button
              onClick={() => { setTab('register'); setRegError(''); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                tab === 'register'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Create Account
            </button>
          </div>

          {/* Card */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
            {tab === 'signin' ? (
              <>
                <h2 className="text-xl font-bold text-slate-900 mb-1">Welcome back</h2>
                <p className="text-slate-500 text-sm mb-6">Sign in to your ProjectFlow account</p>

                <form onSubmit={handleSignIn} className="space-y-4" noValidate>
                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Email address
                    </label>
                    <input
                      type="email"
                      value={signInEmail}
                      onChange={e => setSignInEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={signInShowPw ? 'text' : 'password'}
                        value={signInPassword}
                        onChange={e => setSignInPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="current-password"
                        className="w-full px-3 py-2.5 pr-10 rounded-lg border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                      />
                      <button
                        type="button"
                        onClick={() => setSignInShowPw(v => !v)}
                        className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600"
                      >
                        {signInShowPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Error */}
                  {signInError && (
                    <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {signInError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={signInLoading}
                    className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium text-sm hover:bg-blue-700 disabled:opacity-60 transition"
                  >
                    {signInLoading ? 'Signing in…' : 'Sign In'}
                  </button>
                </form>

                {/* Demo logins */}
                <div className="mt-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex-1 h-px bg-slate-200" />
                    <span className="text-xs text-slate-400 font-medium">Demo accounts</span>
                    <div className="flex-1 h-px bg-slate-200" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {DEMO_USERS.map(user => (
                      <button
                        key={user.email}
                        onClick={() => handleDemoLogin(user)}
                        disabled={signInLoading}
                        className="flex flex-col items-start p-3 rounded-xl border border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50 text-left transition disabled:opacity-50"
                      >
                        <div className="flex items-center gap-2 w-full mb-1">
                          <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                            {user.name[0]}
                          </div>
                          <span className="text-xs font-semibold text-slate-800 truncate">{user.name.split(' ')[0]}</span>
                        </div>
                        <span className={`text-xs px-1.5 py-0.5 rounded-md font-medium ${user.roleColor}`}>
                          {user.role}
                        </span>
                        <span className="text-xs text-slate-400 mt-1 truncate w-full">{user.email}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold text-slate-900 mb-1">Create your account</h2>
                <p className="text-slate-500 text-sm mb-6">Start managing projects in minutes</p>

                <form onSubmit={handleRegister} className="space-y-4" noValidate>
                  {/* Name */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Full name</label>
                    <input
                      type="text"
                      value={regName}
                      onChange={e => setRegName(e.target.value)}
                      placeholder="Jane Doe"
                      autoComplete="name"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email address</label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={e => setRegEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                    <div className="relative">
                      <input
                        type={regShowPw ? 'text' : 'password'}
                        value={regPassword}
                        onChange={e => setRegPassword(e.target.value)}
                        placeholder="Min. 6 characters"
                        autoComplete="new-password"
                        className="w-full px-3 py-2.5 pr-10 rounded-lg border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                      />
                      <button
                        type="button"
                        onClick={() => setRegShowPw(v => !v)}
                        className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600"
                      >
                        {regShowPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm password */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Confirm password</label>
                    <input
                      type={regShowPw ? 'text' : 'password'}
                      value={regConfirm}
                      onChange={e => setRegConfirm(e.target.value)}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                  </div>

                  {/* Error */}
                  {regError && (
                    <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {regError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={regLoading}
                    className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium text-sm hover:bg-blue-700 disabled:opacity-60 transition"
                  >
                    {regLoading ? 'Creating account…' : 'Create Account'}
                  </button>
                </form>

                <p className="mt-4 text-center text-xs text-slate-400">
                  Already have an account?{' '}
                  <button onClick={() => setTab('signin')} className="text-blue-600 hover:underline font-medium">
                    Sign in
                  </button>
                </p>
              </>
            )}
          </div>

          <p className="text-center text-xs text-slate-400 mt-6">
            By using ProjectFlow you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
