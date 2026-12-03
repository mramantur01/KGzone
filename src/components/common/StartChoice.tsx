import { useBackClose } from '../../utils/backClose';
import React, { useEffect, useRef, useState } from 'react';
import { backdropClose } from '../../utils/backdrop';

// «Что вас интересует?»: once per visit (a new tab or the app opened again), only when the main address is opened.
// - Not shown when someone arrives on a specific page (a part, a shop, a catalog link from Google).
// - Not shown to search robots.
// - «Запомнить мой выбор»: the next visits go straight to that section without asking.

const ASKED = 'kgz-start-asked';      // sessionStorage: already asked in this visit
const REMEMBER = 'kgz-start-choice';  // localStorage: 'home' | 'parts'
const DIALOG_LABEL = 'Что вас интересует?';

const isRobot = () => typeof navigator !== 'undefined' && /bot|crawl|spider|lighthouse|prerender|slurp|facebookexternalhit/i.test(navigator.userAgent);
const onMainAddress = () => (window.location.pathname.replace(/\/+$/, '') || '/') === '/';
const read = (s: Storage, k: string) => { try { return s.getItem(k); } catch { return null; } };
const write = (s: Storage, k: string, v: string) => { try { s.setItem(k, v); } catch { /* storage unavailable */ } };

export const StartChoice: React.FC<{ onOpenParts: () => void }> = ({ onOpenParts }) => {
  const [open, setOpen] = useState(false);
  const [remember, setRemember] = useState(false);
  useBackClose(open, () => setOpen(false));
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isRobot() || !onMainAddress() || read(sessionStorage, ASKED)) return;
    const saved = read(localStorage, REMEMBER);
    if (saved === 'parts') { write(sessionStorage, ASKED, '1'); onOpenParts(); return; }
    if (saved === 'home') { write(sessionStorage, ASKED, '1'); return; }
    const t = window.setTimeout(() => { write(sessionStorage, ASKED, '1'); setOpen(true); }, 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;
  const pick = (choice: 'home' | 'parts') => {
    if (remember) write(localStorage, REMEMBER, choice);
    setOpen(false);
    if (choice === 'parts') onOpenParts();
  };
  return (
    <div {...backdropClose(() => setOpen(false))} role="dialog" aria-modal="true" aria-label={DIALOG_LABEL} className="fixed inset-0 z-[85] bg-black/55 flex items-center justify-center p-5">
      <div className="w-full max-w-[380px] rounded-[22px] bg-[#fff] p-5 pt-6 shadow-2xl text-center">
        <div className="text-[22px] font-black tracking-tight text-[#111]">KG<span className="text-[#C8102E]">zone</span></div>
        <h2 className="mt-2 text-[22px] font-black text-[#111] leading-tight">Что вас интересует?</h2>
        <p className="mt-1 mb-4 text-sm text-[#666]">Выберите, с чего начать — потом можно перейти куда угодно</p>
        <button ref={first} type="button" onClick={() => pick('home')} className="w-full mb-2.5 flex items-center gap-3 text-left rounded-2xl border-2 border-[#e5e7eb] bg-[#fff] hover:border-[#C8102E] px-3.5 py-3 cursor-pointer">
          <span className="shrink-0 w-11 h-11 rounded-xl bg-[#f1f3f6] flex items-center justify-center text-2xl" aria-hidden>🚗</span>
          <span><b className="block text-[17px] font-black text-[#111]">Главная страница</b><small className="block text-[12.5px] text-[#666]">Автомобили в продаже</small></span>
        </button>
        <button type="button" onClick={() => pick('parts')} className="w-full mb-3 flex items-center gap-3 text-left rounded-2xl border-2 border-[#C8102E] bg-gradient-to-r from-[#C8102E] to-[#E8352B] px-3.5 py-3 cursor-pointer">
          <span className="shrink-0 w-11 h-11 rounded-xl bg-white/25 flex items-center justify-center text-2xl" aria-hidden>⚙️</span>
          <span><b className="block text-[17px] font-black text-[#fff]">Автозапчасти</b><small className="block text-[12.5px] text-[#ffe1e5]">Поиск по VIN и номеру детали</small></span>
        </button>
        <label className="inline-flex items-center gap-2 text-[12.5px] text-[#666] cursor-pointer select-none">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="w-4 h-4 accent-[#C8102E]" />
          Запомнить мой выбор
        </label>
      </div>
    </div>
  );
};

export const START_DIALOG_LABEL = DIALOG_LABEL;
