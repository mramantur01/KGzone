// Shared API plumbing: JSON requests and the admin password (the server's ADMIN_TOKEN),
// which is kept only for the current browser session.

import { demoResponse, isDemoCabinet } from './demo';

const ADMIN_KEY = 'kgzone-admin-token';

export const getAdminKey = (): string => {
  try { return sessionStorage.getItem(ADMIN_KEY) || ''; } catch { return ''; }
};
export const setAdminKey = (key: string) => {
  try { key ? sessionStorage.setItem(ADMIN_KEY, key) : sessionStorage.removeItem(ADMIN_KEY); } catch { /* private mode */ }
};

export type ApiError = Error & { status?: number };

const DEVICE_KEY = 'kgz-device';
const deviceId = () => {
  try {
    let d = localStorage.getItem(DEVICE_KEY);
    if (!d) { d = crypto.randomUUID(); localStorage.setItem(DEVICE_KEY, d); }
    return d;
  } catch { return ''; }
};

export async function call<T>(url: string, init: RequestInit = {}, admin = false): Promise<T> {
  if (isDemoCabinet()) {
    const demo = demoResponse(url, (init.method || 'GET').toUpperCase());
    if (demo !== undefined) return demo as T;
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (admin && getAdminKey()) headers['x-admin-token'] = getAdminKey();
  if (/^\/api\/auth\/(register|login)/.test(url)) { const d = deviceId(); if (d) headers['x-kgz-device'] = d; }
  const res = await fetch(url, { ...init, headers: { ...headers, ...(init.headers as Record<string, string>) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    const err = new Error(data.error || `Ошибка ${res.status}`) as ApiError;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

/**
 * A long list in portions (?page=N): one answer with thousands of goods would not pass through the server.
 * The first portion goes alone, the rest by four at a time.
 */
export async function callAll<T>(url: string, keys: string[], admin = false): Promise<T> {
  const portion = (page: number) => call<any>(`${url}${url.includes('?') ? '&' : '?'}page=${page}`, {}, admin);
  const first = await portion(0);
  const got = [first];
  for (let from = 1; from < (first.pages || 1); from += 4) {
    got.push(...await Promise.all(Array.from({ length: Math.min(4, first.pages - from) }, (_, i) => portion(from + i))));
  }
  const all: any = { ...first };
  // an item added between two portions can come twice
  for (const k of keys) all[k] = [...new Map(got.flatMap((g) => g[k] || []).map((x: any) => [x.id, x])).values()];
  return all as T;
}

export const checkAdminKey = async (key: string) => {
  const prev = getAdminKey();
  setAdminKey(key);
  try {
    await call('/api/admin/check', {}, true);
    return true;
  } catch {
    setAdminKey(prev);
    return false;
  }
};

export type ModerationStatus = 'pending' | 'approved' | 'rejected';
export interface ModerationInfo {
  status: ModerationStatus;
  submittedAt?: string;
  reviewedAt?: string;
  reason?: string;
}
