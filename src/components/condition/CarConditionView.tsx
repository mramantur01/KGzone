import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import type { CarCondition } from '../../types/car';
import { useBackClose } from '../../utils/backClose';
import { CarScheme } from './CarScheme';
import { CHECKS, KINDS, PARTS, hasCondition, marksOf } from './conditionData';

const FullPhoto: React.FC<{ src: string; onClose: () => void }> = ({ src, onClose }) => {
  useBackClose(true, onClose);
  return createPortal(
    <div className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-3" onClick={onClose}>
      <img src={src} alt="" className="max-w-full max-h-full object-contain" />
      <button type="button" aria-label="Закрыть" className="absolute top-3 right-3 w-10 h-10 rounded-full bg-black/60 text-[#fff] flex items-center justify-center cursor-pointer"><X size={22} /></button>
    </div>,
    document.body
  );
};

/** What the buyer sees: marks on the car's own photo, close-ups, the scheme and the main checks */
export const CarConditionView: React.FC<{ condition?: CarCondition; brand: string }> = ({ condition, brand }) => {
  const marks = marksOf(condition);
  const [active, setActive] = useState(0);
  const [full, setFull] = useState('');
  const pinned = [...new Set(marks.map((m) => m.pin?.photo).filter(Boolean) as string[])];

  const title = <h3 className="text-base font-bold text-slate-900 mb-3 pb-1 border-b border-slate-200">Состояние кузова</h3>;
  if (!hasCondition(condition)) {
    return (
      <div className="mb-6">
        {title}
        <p className="text-sm text-slate-500">Продавец не указал состояние кузова. Спросите у него перед осмотром.</p>
      </div>
    );
  }

  const current = marks[Math.min(active, marks.length - 1)];
  const photoShown = current?.pin?.photo || pinned[0];
  const select = (i: number) => setActive((i + marks.length) % marks.length);
  const showScheme = marks.length > 0 || condition!.allIntact;

  return (
    <div className="mb-6" data-testid="car-condition">
      {title}
      <div className="flex flex-wrap gap-2 mb-3 text-xs font-bold">
        {condition!.allIntact && !marks.length && <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">Повреждений нет</span>}
        {marks.length > 0 && (
          <>
            <span className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-700">Деталей без отметок: {PARTS.length - marks.length}</span>
            <span className="px-3 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">С отметками: {marks.length}</span>
          </>
        )}
      </div>

      <div className={`grid grid-cols-1 gap-4 ${showScheme ? 'md:grid-cols-2' : ''}`}>
        <div className="space-y-3 min-w-0">
          {photoShown && (
            <div className="relative rounded-xl overflow-hidden border border-slate-200">
              <img src={photoShown} alt="Отметки на фото машины" className="w-full block" loading="lazy" />
              {marks.map((m, i) => (m.pin?.photo === photoShown ? (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={m.label}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 border-white text-[#fff] text-xs font-black flex items-center justify-center cursor-pointer shadow ${i === active ? 'ring-4 ring-white/60 scale-110' : ''}`}
                  style={{ left: `${m.pin.x * 100}%`, top: `${m.pin.y * 100}%`, background: KINDS[m.kind].color }}
                >
                  <span data-no-i18n>{m.n}</span>
                </button>
              ) : null))}
            </div>
          )}

          {current?.photo && (
            <div className="relative rounded-xl overflow-hidden bg-slate-900">
              <button type="button" onClick={() => setFull(current.photo!)} className="block w-full cursor-zoom-in" aria-label="Открыть фото повреждения">
                <img src={current.photo} alt={current.label} className="w-full h-56 object-cover" loading="lazy" />
              </button>
              <div className="absolute left-0 right-0 bottom-0 bg-black/70 text-[#fff] px-3 py-2 flex items-center gap-2 text-sm">
                <span className="w-6 h-6 rounded-full text-xs font-black flex items-center justify-center shrink-0" style={{ background: KINDS[current.kind].color }} data-no-i18n>{current.n}</span>
                <span className="min-w-0"><b className="block truncate">{current.label}</b><span className="text-xs">{KINDS[current.kind].label}</span></span>
                {marks.length > 1 && (
                  <span className="ml-auto flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => select(active - 1)} aria-label="Предыдущее" className="p-1 cursor-pointer"><ChevronLeft size={18} /></button>
                    <button type="button" onClick={() => select(active + 1)} aria-label="Следующее" className="p-1 cursor-pointer"><ChevronRight size={18} /></button>
                  </span>
                )}
              </div>
            </div>
          )}

          {marks.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {marks.map((m, i) => (
                <li key={m.key}>
                  <button type="button" onClick={() => setActive(i)} className={`w-full flex items-center gap-2.5 py-2 px-1 text-left text-sm cursor-pointer rounded ${i === active ? 'bg-slate-100' : ''}`}>
                    <span className="w-6 h-6 rounded-full text-[#fff] text-xs font-black flex items-center justify-center shrink-0" style={{ background: KINDS[m.kind].color }} data-no-i18n>{m.n}</span>
                    <b className="font-semibold text-slate-900">{m.label}</b>
                    <span className="ml-auto text-xs text-slate-500">{KINDS[m.kind].label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {showScheme && <CarScheme condition={condition} brand={brand} className="w-full max-w-xs mx-auto" />}
      </div>

      <div className="mt-3">
        {CHECKS.map((c) => {
          const v = condition![c.key];
          if (!v) return null;
          return (
            <div key={c.key} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 text-sm">
              <span className="text-slate-700">{c.label}</span>
              <span className={`font-bold text-right ${v === 'ok' ? 'text-emerald-700' : 'text-amber-700'}`}>{v === 'ok' ? `✓ ${c.ok}` : c.bad}</span>
            </div>
          );
        })}
      </div>
      {condition!.sheet && (
        <button type="button" onClick={() => setFull(condition!.sheet!)} className="mt-3 w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 hover:border-[#C8102E] text-slate-800 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer">
          <FileText size={16} /><span>Открыть лист осмотра</span>
        </button>
      )}
      <p className="mt-2 text-[11px] text-slate-500">Состояние указано продавцом. KGzone его не проверял.</p>
      {full && <FullPhoto src={full} onClose={() => setFull('')} />}
    </div>
  );
};
