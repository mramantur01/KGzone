import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, Eye, EyeOff, Loader2, Camera, X, Check, Ban, Clock } from 'lucide-react';
import {
  addWorkshop, editWorkshop, getAllWorkshops, removeWorkshop, setWorkshopStatus,
  addMyWorkshop, editMyWorkshop, getMyWorkshops, removeMyWorkshop, type Workshop, type WorkshopInput,
} from '../../api/workshops';
import { uploadPhoto } from '../../api/upload';
import { CityOptions } from '../common/CityOptions';

// Control Panel → «СТО» (mode "admin"): the owner adds car services and checks the ones companies add.
// Cabinet → «Мой автосервис (СТО)» (mode "mine"): an ИП / ОсОО adds its own car service; it shows after the owner's check.
// Clients write to the service in WhatsApp or call.

const empty = (): WorkshopInput => ({ name: '', city: 'Бишкек', address: '', hours: '', phone: '+996 ', whatsapp: '', mapUrl: '', about: '', photo: '', services: [{ title: '', priceFrom: undefined }] });
const box = 'px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900';
const input = `w-full ${box}`;
const label = 'block text-xs font-bold text-slate-600 mb-1';

const STATUS: Record<string, { text: string; cls: string }> = {
  pending: { text: 'На проверке', cls: 'bg-amber-100 text-amber-800' },
  approved: { text: 'Опубликовано', cls: 'bg-emerald-100 text-emerald-800' },
  rejected: { text: 'Отклонено', cls: 'bg-red-100 text-red-700' },
};

export const WorkshopsPanel: React.FC<{ mode?: 'admin' | 'mine' }> = ({ mode = 'admin' }) => {
  const mine = mode === 'mine';
  const api = mine
    ? { list: getMyWorkshops, add: addMyWorkshop, edit: editMyWorkshop, remove: removeMyWorkshop }
    : { list: getAllWorkshops, add: addWorkshop, edit: editWorkshop, remove: removeWorkshop };
  const [list, setList] = useState<Workshop[] | null>(null);
  const [types, setTypes] = useState<string[]>([]);
  const [form, setForm] = useState<WorkshopInput | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => api.list().then((r) => { setList(r.workshops); setTypes(r.types); }).catch((e) => { setList([]); setMsg(e.message); });
  useEffect(() => { load(); }, []);

  const set = (patch: Partial<WorkshopInput>) => setForm((f) => (f ? { ...f, ...patch } : f));
  const setService = (i: number, patch: Partial<WorkshopInput['services'][number]>) =>
    setForm((f) => (f ? { ...f, services: f.services.map((s, k) => (k === i ? { ...s, ...patch } : s)) } : f));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true); setMsg(null);
    try {
      const body = { ...form, services: form.services.filter((s) => s.title.trim()) };
      if (editId) await api.edit(editId, body); else await api.add(body);
      setMsg(mine
        ? (editId ? 'Изменения сохранены' : 'Отправлено на проверку. Когда владелец сайта одобрит, автосервис появится на странице «СТО». Мы сообщим вам.')
        : (editId ? 'СТО обновлено' : 'СТО добавлено — оно уже на странице «СТО»'));
      setForm(null); setEditId(null);
      await load();
    } catch (err: any) { setMsg(err.message); } finally { setBusy(false); }
  };

  const photo = async (files: FileList | null) => {
    if (!files?.[0]) return;
    setBusy(true);
    try { set({ photo: await uploadPhoto(files[0], 'part') }); } catch (err: any) { setMsg(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-4 text-slate-900">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-black text-lg">{mine ? 'Мой автосервис (СТО)' : 'Автосервисы (СТО)'}</div>
          <p className="text-xs text-slate-600">{mine
            ? 'Добавьте свой СТО: клиенты увидят его на странице «СТО» и запишутся к вам в WhatsApp или позвонят. Бесплатно. Карточка появится после проверки.'
            : 'Клиенты видят их на странице «СТО» и записываются в WhatsApp или по телефону. Автосервисы, добавленные компаниями, ждут вашей проверки.'}</p>
        </div>
        {!form && (
          <button type="button" onClick={() => { setForm(empty()); setEditId(null); setMsg(null); }} className="px-3 py-2 rounded-xl bg-[#C8102E] text-[#fff] text-sm font-black flex items-center gap-1.5 cursor-pointer">
            <Plus size={16} />Добавить СТО
          </button>
        )}
      </div>
      {msg && <p className="text-sm font-semibold text-emerald-700">{msg}</p>}

      {form && (
        <form onSubmit={save} className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between"><b>{editId ? 'Изменить СТО' : 'Новое СТО'}</b>
            <button type="button" onClick={() => { setForm(null); setEditId(null); }} aria-label="Закрыть" className="p-1 cursor-pointer"><X size={16} /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={label}>Название *</label><input value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={80} placeholder="СТО «Мастер Авто»" className={input} /></div>
            <div><label className={label}>Город *</label><select value={form.city} onChange={(e) => set({ city: e.target.value })} className={input}><CityOptions /></select></div>
            <div className="sm:col-span-2"><label className={label}>Адрес *</label><input value={form.address} onChange={(e) => set({ address: e.target.value })} maxLength={160} placeholder="ул. Ахунбаева 120, бокс 3" className={input} /></div>
            <div><label className={label}>Телефон *</label><input value={form.phone} onChange={(e) => set({ phone: e.target.value })} inputMode="tel" placeholder="+996 555 123 456" className={input} /></div>
            <div><label className={label}>WhatsApp (если другой номер)</label><input value={form.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} inputMode="tel" placeholder="тот же, что телефон" className={input} /></div>
            <div><label className={label}>Часы работы</label><input value={form.hours} onChange={(e) => set({ hours: e.target.value })} maxLength={80} placeholder="Пн–Сб 9:00–19:00" className={input} /></div>
            <div><label className={label}>Ссылка на 2ГИС (необязательно)</label><input value={form.mapUrl} onChange={(e) => set({ mapUrl: e.target.value })} placeholder="https://2gis.kg/…" className={input} /></div>
            <div className="sm:col-span-2"><label className={label}>Коротко о СТО</label><textarea value={form.about} onChange={(e) => set({ about: e.target.value })} maxLength={600} rows={2} placeholder="Специализация на Toyota и Lexus, гибриды, гарантия на работу 1 месяц" className={input} /></div>
            <div className="sm:col-span-2">
              <label className={label}>Фото</label>
              <div className="flex items-center gap-3">
                {form.photo && <img src={form.photo} alt="" className="w-24 h-16 rounded-lg object-cover" />}
                <label className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm font-bold flex items-center gap-1.5 cursor-pointer">
                  <Camera size={15} />{form.photo ? 'Заменить фото' : 'Загрузить фото'}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => photo(e.target.files)} />
                </label>
              </div>
            </div>
          </div>
          <div>
            <label className={label}>Услуги и цены * (цена «от», в сомах — можно не указывать)</label>
            <div className="space-y-2">
              {form.services.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <input list="sto-types" value={s.title} onChange={(e) => setService(i, { title: e.target.value })} maxLength={60} placeholder="Развал-схождение" className={`${box} flex-1 min-w-0`} />
                  <input value={s.priceFrom ?? ''} onChange={(e) => setService(i, { priceFrom: Number(e.target.value.replace(/\D/g, '')) || undefined })} inputMode="numeric" placeholder="от, сом" className={`${box} w-28 shrink-0`} />
                  <button type="button" onClick={() => set({ services: form.services.filter((_, k) => k !== i) })} aria-label="Убрать услугу" className="px-2 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"><Trash2 size={15} /></button>
                </div>
              ))}
              <datalist id="sto-types">{types.map((t) => <option key={t} value={t} />)}</datalist>
              <button type="button" onClick={() => set({ services: [...form.services, { title: '', priceFrom: undefined }] })} className="text-sm font-bold text-[#1d6fb8] cursor-pointer">+ ещё услуга</button>
            </div>
          </div>
          <button type="submit" disabled={busy} className="px-4 py-2.5 rounded-xl bg-emerald-600 text-[#fff] text-sm font-black flex items-center gap-2 cursor-pointer disabled:opacity-60">
            {busy && <Loader2 size={15} className="animate-spin" />}{editId ? 'Сохранить' : 'Добавить СТО'}
          </button>
        </form>
      )}

      {list === null ? <Loader2 className="animate-spin text-slate-400" /> : list.length === 0 ? (
        <p className="text-sm text-slate-500">{mine ? 'Вы ещё не добавили свой автосервис. Нажмите «Добавить СТО».' : 'Пока нет ни одного СТО. Нажмите «Добавить СТО».'}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {[...list].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending')).map((w) => (
            <li key={w.id} className="py-2.5 flex items-center gap-3">
              {w.photo ? <img src={w.photo} alt="" className="w-14 h-10 rounded-lg object-cover" /> : <div className="w-14 h-10 rounded-lg bg-slate-100" />}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`font-bold truncate ${w.hidden ? 'text-slate-400 line-through' : ''}`} data-no-i18n>{w.name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${STATUS[w.status || 'approved'].cls}`}>{STATUS[w.status || 'approved'].text}</span>
                </div>
                <div className="text-xs text-slate-500 truncate" data-no-i18n>{w.city}, {w.address} · +{w.phone} · услуг: {w.services.length}{!mine && w.ownerName ? ` · от ${w.ownerName}` : ''}</div>
                {w.status === 'rejected' && w.rejectReason && <div className="text-xs text-red-700 mt-0.5">Причина: <span data-no-i18n>{w.rejectReason}</span>{mine ? ' — исправьте и сохраните, карточка снова уйдёт на проверку.' : ''}</div>}
              </div>
              {!mine && w.status === 'pending' && (
                <>
                  <button type="button" title="Одобрить" onClick={async () => { await setWorkshopStatus(w.id, 'approved'); load(); }} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-[#fff] text-xs font-black flex items-center gap-1 cursor-pointer"><Check size={14} />Одобрить</button>
                  <button type="button" title="Отклонить" onClick={async () => { const r = prompt('Причина отказа (её увидит автосервис):', 'Не удалось проверить адрес или телефон'); if (r !== null) { await setWorkshopStatus(w.id, 'rejected', r); load(); } }} className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-black flex items-center gap-1 cursor-pointer"><Ban size={14} />Отклонить</button>
                </>
              )}
              {mine && w.status === 'pending' && <Clock size={16} className="text-amber-600" aria-label="На проверке" />}
              <button type="button" title={w.hidden ? 'Показать на сайте' : 'Скрыть с сайта'} onClick={async () => { await api.edit(w.id, { hidden: !w.hidden }); load(); }} className="p-2 rounded-lg hover:bg-slate-100 cursor-pointer">{w.hidden ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              <button type="button" title="Изменить" onClick={() => { setEditId(w.id); setMsg(null); setForm({ name: w.name, city: w.city, address: w.address, hours: w.hours, phone: '+' + w.phone, whatsapp: w.whatsapp && w.whatsapp !== w.phone ? '+' + w.whatsapp : '', mapUrl: w.mapUrl || '', about: w.about || '', photo: w.photo || '', services: w.services.length ? w.services : [{ title: '', priceFrom: undefined }], hidden: w.hidden }); }} className="p-2 rounded-lg hover:bg-slate-100 cursor-pointer"><Pencil size={16} /></button>
              <button type="button" title="Удалить" onClick={async () => { if (confirm(`Удалить СТО «${w.name}»?`)) { await api.remove(w.id); load(); } }} className="p-2 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer"><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
