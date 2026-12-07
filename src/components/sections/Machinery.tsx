// «Спецтехника» and «Сельхозтехника»: two separate sections that are still being built.
// For now each has its own address and an honest «в разработке» page.
import React from 'react';
import { ChevronRight, Cog, Tractor, Truck } from 'lucide-react';
import { openTab } from '../../seo/routes';

export type MachineryKind = 'special' | 'farm';

const SECTIONS = {
  special: {
    title: 'Спецтехника',
    icon: Truck,
    examples: ['Экскаваторы', 'Погрузчики', 'Автокраны', 'Бульдозеры', 'Самосвалы'],
    text: 'Здесь будут объявления о спецтехнике и запчасти к ней.',
  },
  farm: {
    title: 'Сельхозтехника',
    icon: Tractor,
    examples: ['Тракторы', 'Комбайны', 'Сеялки', 'Плуги', 'Пресс-подборщики'],
    text: 'Здесь будут объявления о сельхозтехнике и запчасти к ней.',
  },
} as const;

const KINDS: MachineryKind[] = ['special', 'farm'];

const open = (kind: MachineryKind) => {
  openTab(kind);
  window.scrollTo({ top: 0 });
};

/** Two entry cards on the parts page */
export const MachineryTiles: React.FC = () => (
  <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4">
    {KINDS.map((kind) => {
      const s = SECTIONS[kind];
      const Icon = s.icon;
      return (
        <button
          key={kind}
          type="button"
          data-testid={`machinery-${kind}`}
          onClick={() => open(kind)}
          className="min-w-0 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 p-3 rounded-2xl bg-neutral-900 border border-neutral-800 hover:border-amber-400 text-left cursor-pointer transition-colors"
        >
          <Icon size={26} className="text-amber-400 shrink-0" />
          <span className="min-w-0 sm:flex-1">
            <span className="block text-[13px] sm:text-sm font-black text-white break-words">{s.title}</span>
            <span className="block text-[11px] text-amber-400 font-semibold">В разработке</span>
          </span>
          <ChevronRight size={16} className="text-neutral-500 shrink-0 max-sm:hidden" />
        </button>
      );
    })}
  </div>
);

export const MachineryPage: React.FC<{ kind: MachineryKind }> = ({ kind }) => {
  const s = SECTIONS[kind];
  const Icon = s.icon;
  return (
    <div className="max-w-2xl mx-auto px-4 py-10 sm:py-16" data-testid="machinery-page">
      <div className="rounded-3xl bg-neutral-900 border border-neutral-800 p-6 sm:p-10 text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-amber-400/15 border border-amber-400/50 flex items-center justify-center">
          <Icon size={40} className="text-amber-400" />
        </div>
        <h1 className="mt-4 text-2xl sm:text-3xl font-black text-white">{s.title}</h1>
        <p className="mt-2 inline-block px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black">Раздел в разработке</p>
        <p className="mt-4 text-sm text-neutral-300">{s.text}</p>
        <ul className="mt-4 flex flex-wrap justify-center gap-2">
          {s.examples.map((x) => (
            <li key={x} className="px-3 py-1.5 rounded-full bg-neutral-950 border border-neutral-800 text-xs text-neutral-300">{x}</li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => { openTab('parts'); window.scrollTo({ top: 0 }); }}
          className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold cursor-pointer"
        >
          <Cog size={16} />
          <span>Автозапчасти для легковых машин</span>
        </button>
      </div>
    </div>
  );
};
