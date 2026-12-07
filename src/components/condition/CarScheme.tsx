import React, { useId } from 'react';
import type { CarCondition, PartKey } from '../../types/car';
import { KINDS, marksOf, partLabel } from './conditionData';

// The whole car unfolded: left side, view from above, right side; the front looks up.
// It is drawn lying (front to the left) and then turned by 90 degrees.

const SIDE = 'M28 150C26 130 34 118 52 113C100 103 168 97 232 93C276 60 322 40 398 39C470 39 518 61 558 87C602 89 646 93 662 102C676 112 678 136 674 152C672 164 664 169 650 170L612 171A54 54 0 0 0 504 171L218 171A54 54 0 0 0 110 171L56 170C38 168 30 162 28 150Z';
const TOP = 'M34 140C34 82 48 52 112 44C232 31 470 31 590 43C650 51 670 88 670 140C670 192 650 229 590 237C470 249 232 249 112 236C48 228 34 198 34 140Z';
const INK = '#1f2937';

/** Clickable areas, in the coordinates of the top view and of a side */
const TOP_AREAS: [PartKey, number, number][] = [
  ['bumperF', 0, 62], ['hood', 62, 232], ['windshield', 232, 322], ['roof', 322, 458], ['rearGlass', 458, 538], ['trunk', 538, 642], ['bumperR', 642, 700],
];
const SIDE_AREAS: [PartKey, PartKey, number, number][] = [
  ['fenderFL', 'fenderFR', 0, 218], ['doorFL', 'doorFR', 218, 396], ['doorRL', 'doorRR', 396, 505], ['fenderRL', 'fenderRR', 505, 700],
];

/** Where the number of a mark stands, in the coordinates of the turned picture (610 × 700) */
const PIN: Record<PartKey, [number, number]> = {
  bumperF: [305, 48], hood: [305, 150], windshield: [305, 275], roof: [305, 390], rearGlass: [305, 498], trunk: [305, 588], bumperR: [305, 658],
  fenderFL: [100, 110], doorFL: [92, 300], doorRL: [92, 450], fenderRL: [100, 585],
  fenderFR: [510, 110], doorFR: [518, 300], doorRR: [518, 450], fenderRR: [510, 585],
};

const star = (x: number, y: number, r: number) => (
  <g stroke="#334155" fill="none">
    <circle cx={x} cy={y} r={r} fill="#fff" strokeWidth={r / 6} />
    {[-90, 30, 150].map((a) => (
      <path key={a} d={`M${x} ${y}L${x + r * 0.92 * Math.cos((a * Math.PI) / 180)} ${y + r * 0.92 * Math.sin((a * Math.PI) / 180)}`} strokeWidth={r / 4.2} strokeLinecap="round" />
    ))}
  </g>
);

const wheel = (x: number, badge: boolean) => (
  <g>
    <circle cx={x} cy={171} r={47} fill="#2a2d33" />
    <circle cx={x} cy={171} r={35} fill="#eef1f5" stroke="#8b93a1" />
    {Array.from({ length: 10 }, (_, i) => (i * 36 * Math.PI) / 180).map((a) => (
      <path key={a} d={`M${x} 171L${x + 33 * Math.cos(a)} ${171 + 33 * Math.sin(a)}`} stroke="#7b8391" strokeWidth={3.5} />
    ))}
    {badge ? star(x, 171, 12) : <circle cx={x} cy={171} r={10} fill="#cfd3da" stroke="#556" />}
  </g>
);

interface Props {
  condition?: CarCondition;
  /** Mercedes ads get the three-pointed star */
  brand?: string;
  selected?: PartKey | null;
  onPart?: (key: PartKey) => void;
  className?: string;
}

export const CarScheme: React.FC<Props> = ({ condition, brand, selected, onPart, className }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const badge = /mercedes|мерседес/i.test(brand || '');
  const url = (name: string) => `url(#${name}${uid})`;
  const marks = marksOf(condition);

  const area = (key: PartKey, clip: string, x: number, w: number) => {
    const damage = condition?.parts?.[key];
    const isSelected = selected === key;
    return (
      <rect
        key={key}
        data-part={key}
        clipPath={url(clip)}
        x={x}
        y={0}
        width={w}
        height={280}
        fill={isSelected ? '#0ea5e9' : damage ? KINDS[damage.kind].color : '#ffffff'}
        fillOpacity={isSelected ? 0.6 : damage ? 0.45 : 0}
        stroke={onPart ? INK : 'none'}
        strokeOpacity={0.25}
        pointerEvents={onPart ? 'all' : 'none'}
        style={onPart ? { cursor: 'pointer' } : undefined}
        onClick={onPart ? () => onPart(key) : undefined}
      >
        <title>{partLabel(key)}</title>
      </rect>
    );
  };

  const side = (
    <g>
      <path d={SIDE} fill={url('paint')} stroke={INK} strokeWidth={2} />
      <path d="M252 93C290 65 332 50 386 49L391 90Z M404 49C462 50 500 65 538 87L406 90Z" fill={url('glass')} stroke="#e8ecf2" strokeWidth={3.5} />
      <path d="M200 99Q190 135 212 164M238 164V95M397 164V47M500 164Q496 140 540 90M60 129Q220 112 662 121" fill="none" stroke={INK} opacity={0.6} />
      <path d="M222 158H502" stroke="#fff" strokeWidth={5} />
      <path d="M222 161H502" stroke="#64748b" strokeWidth={2} />
      <rect x={352} y={109} width={28} height={7} rx={3.5} fill="#fff" stroke="#334155" />
      <rect x={466} y={109} width={28} height={7} rx={3.5} fill="#fff" stroke="#334155" />
      <path d="M240 86q18-9 28 3l-8 10q-17 1-20-13z" fill="#e2e8f0" stroke={INK} />
      <path d="M36 126q24-13 62-13l-12 12q-28 6-50 1z" fill="#fff8d8" stroke={INK} />
      <path d="M674 118q-22-9-50-8l12 12q20 3 38-1z" fill="#d7454f" stroke={INK} />
      {wheel(164, badge)}
      {wheel(558, badge)}
    </g>
  );

  return (
    <svg viewBox="0 0 610 700" className={className} role="img" aria-label="Схема кузова" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`paint${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdfdfe" /><stop offset=".42" stopColor="#c3c9d3" /><stop offset=".5" stopColor="#f1f3f6" /><stop offset=".72" stopColor="#cdd2db" /><stop offset="1" stopColor="#8e96a4" />
        </linearGradient>
        <linearGradient id={`roofpaint${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#98a0ad" /><stop offset=".2" stopColor="#dfe3e9" /><stop offset=".5" stopColor="#ffffff" /><stop offset=".8" stopColor="#dfe3e9" /><stop offset="1" stopColor="#98a0ad" />
        </linearGradient>
        <linearGradient id={`glass${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#141d29" /><stop offset=".48" stopColor="#3e5470" /><stop offset=".56" stopColor="#7d95b2" /><stop offset="1" stopColor="#141c28" />
        </linearGradient>
        <clipPath id={`side${uid}`}><path d={SIDE} /></clipPath>
        <clipPath id={`top${uid}`}><path d={TOP} /></clipPath>
      </defs>

      <g transform="translate(610,0) rotate(90)">
        {/* right side */}
        <g transform="translate(0,220) scale(1,-1)">
          {side}
          {SIDE_AREAS.map(([, key, x, to]) => area(key, 'side', x, to - x))}
        </g>
        {/* view from above */}
        <g transform="translate(0,160)">
          <path d="M240 45q-9-27 15-27l14 22z M240 235q-9 27 15 27l14-22z" fill="#e2e8f0" stroke={INK} />
          <path d={TOP} fill={url('roofpaint')} stroke={INK} strokeWidth={2} />
          <path d="M240 62Q312 50 320 72V208Q312 230 240 218Q218 140 240 62Z M458 72Q466 56 524 66Q544 140 524 214Q466 224 458 208Z" fill={url('glass')} stroke="#4b5563" strokeWidth={1.5} />
          <path d="M322 66Q390 56 456 66L456 54Q390 45 322 54Z M322 214Q390 224 456 214L456 226Q390 235 322 226Z" fill={url('glass')} />
          <rect x={334} y={86} width={86} height={108} rx={12} fill={url('glass')} opacity={0.92} />
          <path d="M326 74H452Q460 140 452 206H326Q318 140 326 74Z" fill="none" stroke="#9aa2af" />
          <path d="M62 96Q130 68 214 62M62 184Q130 212 214 218M96 118Q150 108 214 104M96 162Q150 172 214 176M546 66L652 80M546 214L652 200" fill="none" stroke={INK} opacity={0.55} />
          <path d="M44 86q8-22 30-32l6 22q-18 7-36 10z M44 194q8 22 30 32l6-22q-18-7-36-10z" fill="#fff8d8" stroke={INK} />
          <path d="M662 84q-6-20-26-30l-2 22q14 6 28 8z M662 196q-6 20-26 30l-2-22q14-6 28-8z" fill="#d7454f" stroke={INK} />
          <path d="M38 114Q30 140 38 166L52 160Q47 140 52 120Z" fill="#334155" />
          {badge && <>{star(100, 140, 15)}{star(628, 140, 10)}</>}
          {TOP_AREAS.map(([key, x, to]) => area(key, 'top', x, to - x))}
        </g>
        {/* left side */}
        <g transform="translate(0,385)">
          {side}
          {SIDE_AREAS.map(([key, , x, to]) => area(key, 'side', x, to - x))}
        </g>
      </g>

      {marks.map((m) => (
        <g key={m.key} pointerEvents={onPart ? 'all' : 'none'} style={onPart ? { cursor: 'pointer' } : undefined} onClick={onPart ? () => onPart(m.key) : undefined}>
          <circle cx={PIN[m.key][0]} cy={PIN[m.key][1]} r={20} fill={KINDS[m.kind].color} stroke="#fff" strokeWidth={4} />
          <text x={PIN[m.key][0]} y={PIN[m.key][1] + 8} textAnchor="middle" fontSize={23} fontWeight={700} fill="#fff" data-no-i18n>{m.n}</text>
        </g>
      ))}
    </svg>
  );
};
