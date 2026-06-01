import { useAuthStore } from '../stores/authStore';

export const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

// Shared in-flight refresh promise — prevents parallel 401s from triggering multiple refreshes
let refreshing: Promise<string> | null = null;

export async function request<T>(token: string, path: string, options: RequestInit = {}): Promise<T> {
  const buildHeaders = (t: string) => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${t}`,
    ...options.headers,
  });

  let res = await fetch(`${BASE_URL}${path}`, { ...options, headers: buildHeaders(token) });

  if (res.status === 401) {
    if (!refreshing) {
      const { refreshToken, setAccessToken, logout } = useAuthStore.getState();
      if (!refreshToken) {
        logout();
        throw { detail: 'Session expired. Please log in again.' };
      }
      refreshing = fetch(`${BASE_URL}/users/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh: refreshToken }),
      })
        .then(async (r) => {
          if (!r.ok) {
            useAuthStore.getState().logout();
            throw { detail: 'Session expired. Please log in again.' };
          }
          const { access } = await r.json();
          setAccessToken(access);
          return access as string;
        })
        .finally(() => { refreshing = null; });
    }

    const newToken = await refreshing;
    res = await fetch(`${BASE_URL}${path}`, { ...options, headers: buildHeaders(newToken) });
  }

  if (!res.ok) {
    let err: unknown;
    try { err = await res.json(); }
    catch { err = { detail: `${res.status} ${res.statusText}` }; }
    throw err;
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}
