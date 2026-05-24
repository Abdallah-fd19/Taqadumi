import type { AuthResponse, LoginCredentials, RegisterCredentials, RegisterResponse } from '../types/auth';

const BASE_URL = 'http://localhost:8000';

export async function login(credentials: LoginCredentials): Promise<AuthResponse> {
  const res = await fetch(`${BASE_URL}/users/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function register(credentials: RegisterCredentials): Promise<RegisterResponse> {
  const res = await fetch(`${BASE_URL}/users/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function verifyEmail(token: string): Promise<AuthResponse> {
  const res = await fetch(`${BASE_URL}/users/verify-email/?token=${token}`);
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function resendVerification(email: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/users/resend-verification/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw data;
  }
}
