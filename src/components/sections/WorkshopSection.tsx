import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Clock, Phone, MessageCircle, Wrench, Search, Navigation, Store, Loader2 } from 'lucide-react';
import type { Currency, Language, WorkshopBooking } from '../../types/car';
import { KochkorMuyuzIcon } from '../ornaments/KyrgyzOrnaments';
import { PartsSliderBanner, type OfferBlock } from './PartsSliderBanner';
import { RegionFilterOptions } from '../common/CityOptions';
import { placeMatches } from '../../data/regions';
import { getWorkshops, workshopPhone, workshopWhatsApp, type Workshop } from '../../api/workshops';
import { siteWhatsApp } from '../../config/site';

// Car services (СТО). Simple on purpose: the site owner adds real workshops in the Control Panel,
// clients pick one and write to it in WhatsApp (a ready message) or call. No booking calendar on the site.

const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1400&q=70`;

interface WorkshopSectionProps {
  currency: Currency;
  language: Language;
  /** Kept for compatibility: booking on the site is switched off */
  onBookingSuccess?: (booking: WorkshopBooking) => void;
}

const gis = (w: Workshop) => w.mapUrl || `https://2gis.kg/search/${encodeURIComponent(`${w.name} ${w.address} ${w.city}`)}`;
const priceText = (n?: number) => (n ? `от ${n.toLocaleString('ru-RU')} сом` : 'цена по договорённости');

export const WorkshopSection: React.FC<WorkshopSectionProps> = ({ language }) => {
  const isKg = language === 'kg';
  const [list, setList] = useState<Workshop[] | null>(null);
  const [types, setTypes] = useState<string[]>([]);
  const [place, setPlace] = useState('');
  const [service, setService] = useState('');
  const [query, setQuery] = useState('');
  const [car, setCar] = useState('');

  useEffect(() => {
    getWorkshops().then((r) => { setList(r.workshops); setTypes(r.types); }).catch(() => setList([]));
  }, []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (list || []).filter((w) =>
      (!place || placeMatches(place, w.city, w.address))
      && (!service || w.services.some((s) => s.title.toLowerCase().includes(service.toLowerCase())))
      && (!q || [w.name, w.address, w.city, w.about, ...w.services.map((s) => s.title)].join(' ').toLowerCase().includes(q)));
  }, [list, place, service, query]);

  const joinUs = siteWhatsApp('Здравствуйте! Хочу добавить свой автосервис (СТО) на KGzone.');

  const offers: OfferBlock[] = [
    {
      id: 1,
      badge: isKg ? 'WhatsApp аркылуу жазылуу' : 'Запись в WhatsApp',
      badgeColor: 'bg-emerald-950/80 border-emerald-600 text-emerald-300',
      title: (<>Запишитесь в СТО <br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-amber-300 to-sky-400">в одно касание</span></>),
      description: 'Выберите автосервис и нажмите «Записаться» — откроется WhatsApp с готовым сообщением. Мастер ответит и назовёт время.',
      stats: [{ label: 'Автосервисов', val: String(list?.length || 0) }, { label: 'Запись', val: 'бесплатно' }],
      buttonText: 'Выбрать СТО',
      buttonAction: () => document.getElementById('sto-list')?.scrollIntoView({ behavior: 'smooth' }),
      accentColor: 'from-emerald-950 via-neutral-950 to-neutral-900',
      bgImage: unsplash('1771340012319-0b4fca008b54'),
      icon: <MessageCircle className="text-emerald-400" size={20} />,
    },
    {
      id: 2,
      badge: 'Цены заранее',
      badgeColor: 'bg-amber-950/80 border-amber-600 text-amber-700 dark:text-amber-300',
      title: (<>Узнайте цену <br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-200 to-red-400">до поездки</span></>),
      description: 'У каждого СТО — список услуг с ценами «от…», адрес на карте и часы работы.',
      stats: [{ label: 'Услуг', val: String(types.length || 0) }, { label: 'Карта', val: '2ГИС' }],
      buttonText: 'Смотреть',
      buttonAction: () => document.getElementById('sto-list')?.scrollIntoView({ behavior: 'smooth' }),
      accentColor: 'from-amber-950 via-neutral-950 to-neutral-900',
      bgImage: unsplash('1615906655593-ad0386982a0f'),
      icon: <Wrench className="text-amber-400" size={20} />,
    },
  ];

  return (
    <div className="bg-gradient-to-b from-[#cfe8d6] via-[#e4f2e8] to-[#cfe8d6] dark:from-[#1a5c3c] dark:via-[#237a50] dark:to-[#1a5c3c] pt-3 pb-6 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading row (same style as the parts catalog) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 py-2 border-y border-slate-200 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-px rounded-full bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-700/60 text-[#C8102E] dark:text-red-400 text-[9px] font-black uppercase tracking-wider">
              <KochkorMuyuzIcon size={10} />
              <span>{isKg ? 'KGzone • Автосервис жана СТО' : 'KGzone • Автосервис и СТО'}</span>
            </div>
            <h1 className="text-base sm:text-xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              {isKg ? 'Кыргызстандагы автосервистер жана СТО' : 'Автосервисы и СТО Кыргызстана'}
            </h1>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">Цены, адреса и запись в WhatsApp — без звонков по кругу</p>
          </div>
        </div>

        {/* Slider: two blocks, then the paid ad places for this page */}
        <PartsSliderBanner language={language} place="sto" offers={offers} />

        {/* Filters */}
        <div id="sto-list" className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-3 sm:p-4 mb-4 space-y-3 scroll-mt-28">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label className="relative">
              <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-red-500 pointer-events-none" />
              <select value={place} onChange={(e) => setPlace(e.target.value)} aria-label="Город или область" className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm">
                <option value="">Все города и области</option>
                <RegionFilterOptions />
              </select>
            </label>
            <label className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Название, адрес или услуга" className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm" />
            </label>
            <input value={car} onChange={(e) => setCar(e.target.value)} maxLength={60} placeholder="Ваша машина (для сообщения), напр. Camry 70" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm" />
          </div>
          {types.length > 0 && (
            <div className="flex flex-wrap gap-1.5" aria-label="Услуга">
              {['', ...types].map((t) => (
                <button key={t || 'all'} type="button" onClick={() => setService(t)} className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${service === t ? 'bg-[#C8102E] border-[#C8102E] text-[#fff]' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-[#C8102E]'}`}>
                  {t || 'Все услуги'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cards */}
        {list === null ? (
          <div className="py-16 flex justify-center text-slate-500"><Loader2 className="animate-spin" /></div>
        ) : shown.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-8 text-center space-y-3">
            <Store size={36} className="mx-auto text-slate-400" />
            <div className="font-black text-slate-900 dark:text-white text-lg">{list.length ? 'По этим условиям СТО не нашлось' : 'Скоро здесь появятся автосервисы вашего города'}</div>
            <p className="text-sm text-slate-600 dark:text-slate-300">{list.length ? 'Попробуйте другой город или услугу.' : 'Мы добавляем проверенные СТО с адресами, ценами и записью в WhatsApp.'}</p>
            {joinUs && (
              <a href={joinUs} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-[#fff] text-sm font-black">
                <MessageCircle size={16} />Добавить свой СТО — бесплатно
              </a>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {shown.map((w) => (
              <article key={w.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col">
                {w.photo && <img src={w.photo} alt="" loading="lazy" className="w-full aspect-[16/9] object-cover bg-slate-100" />}
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <h2 className="font-black text-lg text-slate-900 dark:text-white leading-tight" data-no-i18n>{w.name}</h2>
                    <a href={gis(w)} target="_blank" rel="noopener noreferrer" className="mt-1 text-sm text-slate-600 dark:text-slate-300 flex items-start gap-1.5 hover:text-[#1d6fb8]">
                      <MapPin size={15} className="text-red-500 shrink-0 mt-0.5" /><span data-no-i18n>{w.city}, {w.address}</span><Navigation size={13} className="text-[#1d6fb8] shrink-0 mt-1" />
                    </a>
                    {w.hours && <div className="mt-1 text-sm text-slate-600 dark:text-slate-300 flex items-center gap-1.5"><Clock size={15} className="text-slate-400" /><span data-no-i18n>{w.hours}</span></div>}
                  </div>
                  {w.about && <p className="text-sm text-slate-700 dark:text-slate-300" data-no-i18n>{w.about}</p>}
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm border-y border-slate-100 dark:border-slate-800">
                    {w.services.map((s) => (
                      <li key={s.title} className="py-1.5 flex items-center justify-between gap-2">
                        <span className="text-slate-800 dark:text-slate-200" data-no-i18n>{s.title}</span>
                        <span className="flex items-center gap-2 shrink-0">
                          <span className="font-bold text-emerald-700 dark:text-emerald-400 text-xs">{priceText(s.priceFrom)}</span>
                          <a href={workshopWhatsApp(w, s.title, car)} target="_blank" rel="noopener noreferrer" title="Записаться на эту услугу" className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-black hover:bg-emerald-100">Записаться</a>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto grid grid-cols-2 gap-2">
                    <a href={workshopWhatsApp(w, service || undefined, car)} target="_blank" rel="noopener noreferrer" className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-[#fff] text-sm font-black flex items-center justify-center gap-1.5">
                      <MessageCircle size={16} />Записаться в WhatsApp
                    </a>
                    <a href={`tel:${workshopPhone(w)}`} className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-900 dark:text-white text-sm font-black flex items-center justify-center gap-1.5">
                      <Phone size={16} />Позвонить
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {list && list.length > 0 && joinUs && (
          <p className="mt-6 text-center text-sm text-slate-700 dark:text-slate-300">
            Вы владелец СТО? <a href={joinUs} target="_blank" rel="noopener noreferrer" className="font-black text-[#C8102E] underline">Добавим ваш автосервис бесплатно</a>
          </p>
        )}
      </div>
    </div>
  );
};
