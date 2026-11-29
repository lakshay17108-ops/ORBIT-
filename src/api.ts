import { AppState, User } from './types';

const TOKEN_KEY = 'projectflow_token';

interface ApiErrorBody {
  error?: string;
}

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`/api${path}`, { ...init, headers });
  const body = await response.json() as ApiErrorBody & T;
  if (!response.ok) {
    throw new ApiError(body.error || `Request failed (${response.status}).`, response.status);
  }
  return body;
}

interface AuthResponse {
  user: User;
  token: string;
}

export async function loginRequest(email: string, password: string): Promise<User> {
  const result = await request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  localStorage.setItem(TOKEN_KEY, result.token);
  return result.user;
}

export async function registerRequest(name: string, email: string, password: string): Promise<User> {
  const result = await request<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
  localStorage.setItem(TOKEN_KEY, result.token);
  return result.user;
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export async function getServerState(): Promise<{ state: AppState | null; user: User }> {
  return request('/state');
}

export async function saveServerState(state: AppState): Promise<void> {
  await request('/state', {
    method: 'PUT',
    body: JSON.stringify({ state }),
  });
}
