import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, FileText, Loader2, MapPin, X } from 'lucide-react';
import type { CarCondition, DamageKind, PartDamage, PartKey } from '../../types/car';
import { uploadPhoto } from '../../api/upload';
import { useBackClose } from '../../utils/backClose';
import { CarScheme } from './CarScheme';
import { CHECKS, KINDS, hasCondition, marksOf, partLabel } from './conditionData';

interface Props {
  value?: CarCondition;
  brand: string;
  /** Listing photos: the seller can show the damaged place on one of them */
  photos: string[];
  onClose: () => void;
  onSave: (condition: CarCondition | undefined) => void | Promise<void>;
}

const chip = (on: boolean) => `px-3 py-2 rounded-lg border text-xs font-bold cursor-pointer ${on ? 'border-[#1d6fb8] bg-sky-50 text-slate-900' : 'border-slate-300 text-slate-600'}`;

/** Seller fills the condition: tap a part, say what happened to it, photograph the place */
export const CarConditionEditor: React.FC<Props> = ({ value, brand, photos, onClose, onSave }) => {
  const [cond, setCond] = useState<CarCondition>(value || {});
  const [part, setPart] = useState<PartKey | null>(null);
  const [pinOn, setPinOn] = useState<string | null>(null); // photo being marked
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const target = useRef<'part' | 'sheet'>('part');
  const [source, setSource] = useState<'part' | 'sheet' | null>(null);
  useBackClose(true, onClose);

  const damage: PartDamage | undefined = part ? cond.parts?.[part] : undefined;
  const setDamage = (key: PartKey, next: PartDamage | undefined) =>
    setCond((c) => {
      const parts = { ...(c.parts || {}) };
      if (next) parts[key] = next; else delete parts[key];
      return { ...c, parts, allIntact: next ? false : c.allIntact };
    });
  const choose = (kind: DamageKind | null) => {
    if (!part) return;
    setDamage(part, kind ? { ...damage, kind } : undefined);
    if (!kind) closeSheet();
  };
  const closeSheet = () => { setPart(null); setPinOn(null); setPicking(false); setSource(null); };
  // «Назад» on a phone closes the open part first, so the marks already made are not lost
  useBackClose(Boolean(part), closeSheet);

  const pickFile = (to: 'part' | 'sheet', from: 'camera' | 'gallery') => {
    target.current = to;
    setSource(null);
    (from === 'camera' ? camera : gallery).current?.click();
  };
  const onFile = async (files: FileList | null) => {
    const file = files?.[0];
    const key = part;
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const url = await uploadPhoto(file, 'car');
      if (target.current === 'sheet') setCond((c) => ({ ...c, sheet: url }));
      else if (key) setCond((c) => (c.parts?.[key] ? { ...c, parts: { ...c.parts, [key]: { ...c.parts[key]!, photo: url } } } : c));
    } catch (e: any) {
      setError(e?.message || 'Не удалось загрузить фото');
    } finally {
      setBusy(false);
    }
  };

  const putPin = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!part || !damage || !pinOn) return;
    const r = e.currentTarget.getBoundingClientRect();
    const round = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
    setDamage(part, { ...damage, pin: { photo: pinOn, x: round((e.clientX - r.left) / r.width), y: round((e.clientY - r.top) / r.height) } });
    setPinOn(null);
    setPicking(false);
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await onSave(hasCondition(cond) ? cond : undefined);
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Не удалось сохранить. Попробуйте ещё раз.');
      setSaving(false);
    }
  };

  const count = marksOf(cond).length;
  const sourceButtons = (to: 'part' | 'sheet') => (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" onClick={() => pickFile(to, 'gallery')} className="py-2.5 rounded-xl bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold cursor-pointer">🖼 Из галереи</button>
      <button type="button" onClick={() => pickFile(to, 'camera')} className="py-2.5 rounded-xl bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold cursor-pointer">📷 Снять на камеру</button>
    </div>
  );

  return createPortal(
    <div className="fixed inset-0 z-[70] bg-black/70 flex items-center justify-center sm:p-3">
      <div role="dialog" aria-modal="true" aria-label="Состояние кузова" className="relative w-full h-full sm:h-auto sm:max-h-[94vh] sm:max-w-md bg-white text-slate-900 sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <b>Состояние кузова</b>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X size={20} /></button>
        </div>

        <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { onFile(e.target.files); e.target.value = ''; }} />
        <input ref={gallery} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files); e.target.value = ''; }} />

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <p className="text-sm text-slate-600">Нажмите на деталь, где есть повреждение. Остальные детали покупатель увидит как детали без отметок.</p>
          <CarScheme condition={cond} brand={brand} selected={part} onPart={(k) => { setPart(k); setPinOn(null); setPicking(false); setSource(null); }} className="w-full max-w-[300px] mx-auto" />
          <button type="button" onClick={() => setCond((c) => ({ ...c, parts: {}, allIntact: !c.allIntact }))} className={`w-full ${chip(Boolean(cond.allIntact))} !text-sm`}>
            {cond.allIntact ? '✓ Вся машина целая' : 'Вся машина целая'}
          </button>

          {CHECKS.map((c) => (
            <div key={c.key}>
              <div className="text-sm font-bold mb-1.5">{c.label}</div>
              <div className="flex flex-wrap gap-2">
                {([[undefined, 'не указывать'], ['ok', c.ok], ['bad', c.bad]] as const).map(([v, label]) => (
                  <button key={label} type="button" onClick={() => setCond((old) => ({ ...old, [c.key]: v }))} className={chip(cond[c.key] === v)}>{label}</button>
                ))}
              </div>
            </div>
          ))}

          <div>
            <div className="text-sm font-bold mb-1.5">Лист осмотра или аукционный лист</div>
            {cond.sheet ? (
              <div className="flex items-center gap-3">
                <img src={cond.sheet} alt="" className="w-16 h-20 object-cover rounded-lg border border-slate-200" />
                <button type="button" onClick={() => setCond((c) => ({ ...c, sheet: undefined }))} className="text-sm text-red-600 font-bold cursor-pointer">Убрать фото</button>
              </div>
            ) : source === 'sheet' ? sourceButtons('sheet') : (
              <button type="button" onClick={() => setSource('sheet')} className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-300 text-slate-600 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer">
                {busy && !part ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}<span>Добавить фото листа</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-3 border-t border-slate-200">
          {error && !part && <p className="text-xs text-red-600 mb-2">{error}</p>}
          <button type="button" onClick={save} disabled={busy || saving} className="w-full py-3 rounded-xl bg-[#C8102E] hover:bg-[#a60d26] disabled:opacity-60 text-white text-sm font-black cursor-pointer">
            <span>{saving ? 'Сохраняем…' : 'Сохранить'}</span>{count > 0 && <span> ({count})</span>}
          </button>
        </div>

        {part && (
          <div className="absolute inset-0 bg-black/40 flex items-end" onClick={closeSheet}>
            <div className="w-full max-h-[85%] overflow-y-auto bg-white rounded-t-3xl p-4 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between"><b>{partLabel(part)}</b><button type="button" onClick={closeSheet} aria-label="Закрыть" className="p-1 cursor-pointer"><X size={18} /></button></div>

              {pinOn ? (
                <>
                  <p className="text-xs text-slate-600">Нажмите на фото там, где повреждение.</p>
                  <img src={pinOn} alt="" onClick={putPin} className="w-full rounded-xl cursor-crosshair" />
                  <button type="button" onClick={() => setPinOn(null)} className="w-full py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-bold cursor-pointer">Назад</button>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => choose(null)} className={`${chip(!damage)} !text-sm flex items-center gap-2`}><span className="w-3.5 h-3.5 rounded-full border border-slate-300" />Целое</button>
                    {(Object.keys(KINDS) as DamageKind[]).map((k) => (
                      <button key={k} type="button" onClick={() => choose(k)} className={`${chip(damage?.kind === k)} !text-sm flex items-center gap-2`}>
                        <span className="w-3.5 h-3.5 rounded-full" style={{ background: KINDS[k].color }} />{KINDS[k].label}
                      </button>
                    ))}
                  </div>

                  {damage && (
                    <>
                      {damage.photo ? (
                        <div className="flex items-center gap-3">
                          <img src={damage.photo} alt="" className="w-24 h-16 object-cover rounded-lg border border-slate-200" />
                          <button type="button" onClick={() => setDamage(part, { ...damage, photo: undefined })} className="text-sm text-red-600 font-bold cursor-pointer">Убрать фото</button>
                        </div>
                      ) : source === 'part' ? sourceButtons('part') : (
                        <button type="button" onClick={() => setSource('part')} className="w-full py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer">
                          {busy ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}<span>Сфотографировать это место</span>
                        </button>
                      )}

                      {photos.length > 0 && (picking ? (
                        <div>
                          <p className="text-xs text-slate-600 mb-1.5">На каком фото это видно?</p>
                          <div className="flex gap-2 overflow-x-auto">
                            {photos.map((url) => (
                              <button key={url} type="button" onClick={() => setPinOn(url)} className="shrink-0 w-24 h-16 rounded-lg overflow-hidden border border-slate-300 cursor-pointer"><img src={url} alt="" className="w-full h-full object-cover" /></button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <button type="button" onClick={() => setPicking(true)} className="w-full py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer">
                          <MapPin size={16} /><span>{damage.pin ? '✓ Отмечено на фото машины' : 'Отметить на фото машины'}</span>
                        </button>
                      ))}
                    </>
                  )}
                  {error && <p className="text-xs text-red-600">{error}</p>}
                  <button type="button" onClick={closeSheet} className="w-full py-3 rounded-xl bg-[#C8102E] text-white text-sm font-black cursor-pointer">Готово</button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
