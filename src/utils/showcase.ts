// The default order of the catalog: parts with a price first, and different kinds side by side
// (engine, gearbox, roof…) instead of a long row of the same bumpers.

type Item = { title: string; priceKgs: number; createdAt?: string; vipUntil?: string };

const kindOf = (p: Item) => p.title.trim().split(/\s+/)[0]?.toLowerCase() || '';

/** One of each kind in turn; inside a kind the newest goes first */
function takeTurns<T extends Item>(list: T[]): T[] {
  const kinds = new Map<string, T[]>();
  for (const p of [...list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))) {
    const k = kindOf(p);
    if (!kinds.has(k)) kinds.set(k, []);
    kinds.get(k)!.push(p);
  }
  const groups = [...kinds.values()];
  const out: T[] = [];
  for (let i = 0; out.length < list.length; i++) for (const g of groups) if (i < g.length) out.push(g[i]);
  return out;
}

export function showcaseOrder<T extends Item>(list: T[], now = Date.now()): T[] {
  const vip = (p: T) => !!p.vipUntil && Date.parse(p.vipUntil) > now; // paid places stay on top
  const rest = list.filter((p) => !vip(p));
  return [...takeTurns(list.filter(vip)), ...takeTurns(rest.filter((p) => p.priceKgs > 0)), ...takeTurns(rest.filter((p) => !(p.priceKgs > 0)))];
}
