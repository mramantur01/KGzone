import type { CarCondition, DamageKind, PartKey } from '../../types/car';

/** Body parts of the scheme (the same keys are checked by the server) */
export const PARTS: { key: PartKey; label: string }[] = [
  { key: 'bumperF', label: 'Бампер передний' },
  { key: 'hood', label: 'Капот' },
  { key: 'windshield', label: 'Стекло лобовое' },
  { key: 'roof', label: 'Крыша' },
  { key: 'rearGlass', label: 'Стекло заднее' },
  { key: 'trunk', label: 'Крышка багажника' },
  { key: 'bumperR', label: 'Бампер задний' },
  { key: 'fenderFL', label: 'Крыло переднее левое' },
  { key: 'doorFL', label: 'Дверь передняя левая' },
  { key: 'doorRL', label: 'Дверь задняя левая' },
  { key: 'fenderRL', label: 'Крыло заднее левое' },
  { key: 'fenderFR', label: 'Крыло переднее правое' },
  { key: 'doorFR', label: 'Дверь передняя правая' },
  { key: 'doorRR', label: 'Дверь задняя правая' },
  { key: 'fenderRR', label: 'Крыло заднее правое' },
];
export const partLabel = (key: PartKey) => PARTS.find((p) => p.key === key)?.label ?? key;

export const KINDS: Record<DamageKind, { label: string; color: string }> = {
  scratch: { label: 'Царапина', color: '#F59E0B' },
  dent: { label: 'Вмятина', color: '#8B5CF6' },
  paint: { label: 'Покрашено', color: '#2F80ED' },
  swap: { label: 'Заменено', color: '#E5333F' },
  rust: { label: 'Ржавчина', color: '#92552B' },
};

/** Marked parts in the order of the scheme: the number of a mark is its place in this list */
export const marksOf = (c?: CarCondition) =>
  PARTS.filter((p) => c?.parts?.[p.key]).map((p, i) => ({ ...p, ...c!.parts![p.key]!, n: i + 1 }));

export const CHECKS = [
  { key: 'frame', label: 'Лонжероны, стойки, пороги', ok: 'целые', bad: 'были повреждения' },
  { key: 'airbags', label: 'Подушки безопасности', ok: 'не срабатывали', bad: 'срабатывали' },
  { key: 'engine', label: 'Двигатель и коробка', ok: 'без замечаний', bad: 'есть замечания' },
] as const;

/** Did the seller say anything at all? */
export const hasCondition = (c?: CarCondition) =>
  Boolean(c && (c.allIntact || Object.keys(c.parts || {}).length || c.frame || c.airbags || c.engine || c.sheet));
