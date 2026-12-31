import React, { useEffect, useState } from 'react';
import { call } from '../../api/admin';

// The front page of the control panel: the main numbers, a visitors line, the most viewed goods and the latest events.
// Colours are set directly so the dark board looks the same in the light and the dark theme of the site.

interface Board {
  series: Record<'visits' | 'registrations' | 'parts' | 'chats', number[]>;
  totals: { sellers: number; liveParts: number };
  topViewed?: { id: string; title: string; views: number }[];
  orders?: { week: number; before: number; recent: { id: string; title: string; customer: string; status: string }[] };
}

const CARD = { background: '#1d222a', color: '#eef1f5' };
const MUTED = { color: '#9aa4b2' };

const week = (v: number[]) => v.slice(-7).reduce((a, b) => a + b, 0);
const weekBefore = (v: number[]) => v.slice(-14, -7).reduce((a, b) => a + b, 0);
const num = (n: number) => n.toLocaleString('ru-RU');

const Change: React.FC<{ now: number; before: number }> = ({ now, before }) => {
  if (!before) return <span style={MUTED}>пока не с чем сравнить</span>;
  const pct = Math.round(((now - before) / before) * 100);
  return <span style={{ color: pct > 0 ? '#4ade80' : pct < 0 ? '#f87171' : '#9aa4b2' }}>{pct > 0 ? '↑' : pct < 0 ? '↓' : '→'} {Math.abs(pct)}% за неделю</span>;
};

const Line: React.FC<{ values: number[] }> = ({ values }) => {
  const max = Math.max(1, ...values);
  const points = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * 300},${76 - (v / max) * 70}`).join(' ');
  return (
    <svg width="100%" height="110" viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">
      <polyline fill="none" stroke="#60a5fa" strokeWidth="2" vectorEffect="non-scaling-stroke" points={points} />
    </svg>
  );
};

export const DashboardDark: React.FC = () => {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { call<Board>('/api/admin/stats', {}, true).then(setBoard).catch((e) => setError(e.message)); }, []);

  if (error) return <p className="p-3 rounded-xl text-xs" style={{ ...CARD, color: '#f87171' }}>{error}</p>;
  if (!board) return <p className="p-3 rounded-xl text-xs" style={CARD}>Загрузка...</p>;

  const s = board.series;
  const cards = [
    { label: 'Посетители за неделю', value: week(s.visits), now: week(s.visits), before: weekBefore(s.visits) },
    { label: 'Запчастей на сайте', value: board.totals.liveParts, now: week(s.parts), before: weekBefore(s.parts) },
    { label: 'Продавцов', value: board.totals.sellers, now: week(s.registrations), before: weekBefore(s.registrations) },
    ...(board.orders ? [{ label: 'Заказы за неделю', value: board.orders.week, now: board.orders.week, before: board.orders.before }] : []),
  ];

  return (
    <div className="space-y-2 text-xs">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {cards.map((c) => (
          <div key={c.label} className="p-3 rounded-xl" style={CARD}>
            <div style={MUTED}>{c.label}</div>
            <div className="text-2xl font-black my-0.5">{num(c.value)}</div>
            {c.label === 'Продавцов' ? <span style={MUTED}>новых людей за неделю: {num(c.now)}</span>
              : c.label === 'Запчастей на сайте' ? <span style={MUTED}>добавлено за неделю: {num(c.now)}</span>
              : <Change now={c.now} before={c.before} />}
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-5 gap-2">
        <div className="lg:col-span-3 p-3 rounded-xl" style={CARD}>
          <div className="font-bold mb-1">Посетители за 2 недели</div>
          <Line values={s.visits} />
        </div>
        <div className="lg:col-span-2 p-3 rounded-xl" style={CARD}>
          <div className="font-bold mb-1.5">Чаще смотрят</div>
          {(board.topViewed || []).length === 0 && <div style={MUTED}>Пока нет просмотров</div>}
          {(board.topViewed || []).map((p) => (
            <div key={p.id} className="flex justify-between gap-2 py-0.5"><span className="truncate" data-no-i18n>{p.title}</span><b>{num(p.views)}</b></div>
          ))}
        </div>
      </div>
      <div className="grid lg:grid-cols-5 gap-2">
        {board.orders && (
          <div className="lg:col-span-3 p-3 rounded-xl" style={CARD}>
            <div className="font-bold mb-1.5">Последние заказы</div>
            {board.orders.recent.length === 0 && <div style={MUTED}>Заказов пока нет</div>}
            {board.orders.recent.map((o) => (
              <div key={o.id} className="flex justify-between gap-2 py-0.5">
                <span className="truncate" data-no-i18n>{o.title} · {o.customer}</span><span className="shrink-0" style={MUTED}>{o.status}</span>
              </div>
            ))}
          </div>
        )}
        <div className="lg:col-span-2 p-3 rounded-xl" style={CARD}>
          <div className="font-bold mb-1.5">За неделю</div>
          <div className="flex justify-between py-0.5"><span>Новых запчастей</span><b>{num(week(s.parts))}</b></div>
          <div className="flex justify-between py-0.5"><span>Новых людей</span><b>{num(week(s.registrations))}</b></div>
          <div className="flex justify-between py-0.5"><span>Новых переписок</span><b>{num(week(s.chats))}</b></div>
        </div>
      </div>
    </div>
  );
};
