import { useSyncExternalStore } from 'react';
import type { AutoPartItem } from '../types/car';
import { AUTO_PARTS } from '../data/mockData';
import { call, callAll, type ModerationInfo, type ModerationStatus } from './admin';
import { HIDE_DEMO_PARTS_AT, vipFirst } from '../utils/demo';

export { getAdminKey, setAdminKey, checkAdminKey } from './admin';

// Client side of the parts catalog: public list, seller submissions (go to moderation),
// and the admin moderation API.

export type PartStatus = ModerationStatus;
export interface ModeratedPart extends AutoPartItem {
  createdAt?: string;
  moderation?: ModerationInfo;
}

// ---- shared catalog store (approved parts from the database + built-in demo listings) ----
let approved: AutoPartItem[] = [];
let snapshot: AutoPartItem[] = AUTO_PARTS;
const listeners = new Set<() => void>();
const emit = () => {
  const ids = new Set(approved.map((p) => p.id));
  const demo = approved.length >= HIDE_DEMO_PARTS_AT ? [] : AUTO_PARTS.filter((p) => !ids.has(p.id));
  snapshot = [...vipFirst(approved), ...demo];
  listeners.forEach((l) => l());
};

type Portion = { parts: AutoPartItem[]; pages?: number };
// «fresh» asks around the shared copies: after the seller's own change the new price must show at once
const portion = (page: number, fresh = false) => call<Portion>(`/api/parts?page=${page}${fresh ? `&t=${Date.now()}` : ''}`);

export async function refreshParts(fresh = false) {
  try {
    const first = await portion(0, fresh);
    const pages = first.pages || 1;
    // First visit: show the first portion at once, the rest arrives behind it
    if (!approved.length && pages > 1) { approved = first.parts; emit(); }
    const all = [...first.parts];
    for (let from = 1; from < pages; from += 4) {
      const group = await Promise.all(Array.from({ length: Math.min(4, pages - from) }, (_, i) => portion(from + i, fresh)));
      group.forEach((g) => all.push(...g.parts));
    }
    // a good added between two portions can come twice
    approved = [...new Map(all.map((p) => [p.id, p])).values()];
    emit();
  } catch {
    // Offline or API down: keep showing what we have
  }
}

/** True for parts stored in the database (editable via the admin API), false for built-in demo listings */
export const isDbPart = (id: string) => approved.some((p) => p.id === id);

let loaded = false;
export function useParts(): AutoPartItem[] {
  if (!loaded) { loaded = true; refreshParts(); }
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => snapshot,
    () => snapshot
  );
}

// ---- seller ----
export const submitPart = (part: Partial<AutoPartItem>) =>
  call<{ id: string; status: PartStatus }>('/api/parts', { method: 'POST', body: JSON.stringify(part) });

// ---- admin ----
export const listAdminParts = (status: PartStatus | 'all' = 'all') =>
  callAll<{ parts: ModeratedPart[] }>(`/api/admin/parts?status=${status}`, ['parts'], true).then((d) => d.parts);

export const moderatePart = async (id: string, action: 'approve' | 'reject', reason?: string) => {
  const r = await call<{ part: ModeratedPart }>(`/api/admin/parts/${encodeURIComponent(id)}/moderate`, {
    method: 'PATCH', body: JSON.stringify({ action, reason }),
  }, true);
  await refreshParts(true);
  return r.part;
};

export const adminAddPart = async (part: Partial<AutoPartItem>) => {
  const r = await call<{ part: AutoPartItem }>('/api/admin/parts', { method: 'POST', body: JSON.stringify(part) }, true);
  await refreshParts(true);
  return r.part;
};

export const adminUpdatePart = async (id: string, patch: Partial<AutoPartItem>) => {
  const r = await call<{ part: ModeratedPart }>(`/api/admin/parts/${encodeURIComponent(id)}`, {
    method: 'PATCH', body: JSON.stringify(patch),
  }, true);
  await refreshParts(true);
  return r.part;
};

export const adminDeletePart = async (id: string) => {
  await call(`/api/admin/parts/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
  await refreshParts(true);
};
