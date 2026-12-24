import { backdropClose } from '../../utils/backdrop';
import { DetailAdStrip } from '../ads/AdSpots';
import { ContactModal } from './ContactModal';
import { money, moneyOther, isOnRequest, somText } from '../../utils/money';
import { partPath } from '../../seo/routes';
import { Share2, ImageDown } from 'lucide-react';
import { ShareImageModal } from '../common/ShareImageModal';
import { partTitle, partDescription } from '../../utils/partText';

/** 1 просмотр, 2 просмотра, 5 просмотров */
const ruCount = (n: number, one: string, few: string, many: string) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };
import { copyText } from '../../utils/copyText';
import { partQuestion } from '../../utils/waMessages';
import React, { useEffect, useState } from 'react';
import { recordView, recordContact } from '../../utils/viewHistory';
import { ReservePart } from './ReservePart';
import { WhereToGet } from './WhereToGet';
import { ReportListingButton } from '../common/ReportListingButton';
import { isDemoListing, DEMO_NOTICE } from '../../utils/demo';
import { SellerContactBlock } from '../chat/SellerContactBlock';
import { VerifiedSellerBadge, OfficialCompanyBadge } from '../common/VerifiedSellerBadge';
import { sameOemOffers } from '../../utils/oemOffers';
import { partSide, partAxle, SIDE_LABEL, AXLE_LABEL, brandInfo, relatedQueries, setPartNote, usePartNotes } from '../../utils/partExtras';
import { partHaystack, smartMatch } from '../../utils/smartSearch';
import { partFitsModel } from '../../utils/partMatching';
import { addToCart, openCart, useCart, guestToSignUp } from '../../utils/cart';
import { placeOf } from '../cart/CartDrawer';
import { PartQuestions } from '../catalog/PartQuestions';
import { AutoPartItem, BuyerOrder, Currency, Language } from '../../types/car';
import { USD_TO_KGS_RATE } from '../../data/mockData';
import { KochkorMuyuzIcon, TundukIcon } from '../ornaments/KyrgyzOrnaments';
import {
  X,
  MapPin,
  Phone,
  MessageCircle,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Truck,
  Store,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  ZoomIn,
  Copy,
  Check,
  Building2,
  UserCheck,
  CreditCard,
  Gauge,
  Video,
  Image as ImageIcon,
  ChevronRight,
  Info,
  Car,
  Eye,
  Heart,
  Search,
} from 'lucide-react';

interface PartDetailModalProps {
  part: AutoPartItem;
  isOpen: boolean;
  onClose: () => void;
  currency: Currency;
  language: Language;
  onOpenOrder: (part: AutoPartItem) => void;
  allParts?: AutoPartItem[];
  onSelectPart?: (part: AutoPartItem) => void;
}

// Created only while open with a part: its hooks must not be skipped by an early return
export const PartDetailModal: React.FC<PartDetailModalProps> = (props) => (props.isOpen && props.part ? <PartDetailWindow key={props.part.id} {...props} /> : null);

const PartDetailWindow: React.FC<PartDetailModalProps> = ({
  part,
  isOpen,
  onClose,
  currency,
  language,
  onOpenOrder,
  allParts = [],
  onSelectPart,
}) => {
  if (!isOpen || !part) return null; // never true here: the wrapper above checks it

  const isKg = language === 'kg';
  const priceSom = part.priceKgs;
  const onRequest = isOnRequest(part.priceKgs);
  const priceUsd = Math.round(priceSom / USD_TO_KGS_RATE);

  // Gallery state
  const galleryImages = part.images && part.images.length > 0 ? part.images : [part.image];
  const [selectedImageIdx, setSelectedImageIdx] = useState<number>(0);
  const [isZoomed, setIsZoomed] = useState<boolean>(false);
  const [copiedOEM, setCopiedOEM] = useState<boolean>(false);
  const [isPhoneRevealed, setIsPhoneRevealed] = useState<boolean>(false);
  const viewsCount = part.views || 0;

  // Leafing through the photos: arrows on screen, arrow keys and a finger swipe
  const photoCount = galleryImages.length;
  const stepPhoto = (step: number) => setSelectedImageIdx((i) => (i + step + photoCount) % photoCount);
  const touchStartX = React.useRef(0);
  const swipeHandlers = {
    onTouchStart: (e: React.TouchEvent) => { e.stopPropagation(); touchStartX.current = e.touches[0].clientX; },
    onTouchEnd: (e: React.TouchEvent) => {
      e.stopPropagation();
      const dx = e.changedTouches[0].clientX - touchStartX.current;
      if (photoCount > 1 && Math.abs(dx) > 40) stepPhoto(dx < 0 ? 1 : -1);
    },
  };
  useEffect(() => {
    if (photoCount < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName)) return;
      if (e.key === 'ArrowLeft') stepPhoto(-1);
      if (e.key === 'ArrowRight') stepPhoto(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [photoCount]);
  // Fixed dark colours: the arrows stay visible on any photo and in the light theme
  const arrowStyle: React.CSSProperties = { background: 'rgba(0,0,0,0.6)', color: '#fff' };
  // The counter sits in a corner that is free: the big view has its close button on the right
  const photoArrows = (corner: 'left-3 top-3' | 'right-3 top-3' | 'left-5 top-7') => photoCount > 1 && (
    <>
      {([-1, 1] as const).map((step) => (
        <button
          key={step}
          type="button"
          aria-label={step < 0 ? 'Предыдущее фото' : 'Следующее фото'}
          onClick={(e) => { e.stopPropagation(); stepPhoto(step); }}
          style={arrowStyle}
          className={`absolute top-1/2 -translate-y-1/2 ${step < 0 ? 'left-3' : 'right-3'} z-10 w-11 h-11 rounded-full flex items-center justify-center text-3xl leading-none pb-1 cursor-pointer`}
        >
          {step < 0 ? '‹' : '›'}
        </button>
      ))}
      <span style={arrowStyle} className={`absolute ${corner} z-10 px-2.5 py-1 rounded-full text-xs font-bold`} data-no-i18n>
        {selectedImageIdx + 1} / {photoCount}
      </span>
    </>
  );

  useEffect(() => {
    recordView({ kind: 'part', id: part.id, title: part.title, image: part.image, price: somText(part.priceKgs) });
    setSelectedImageIdx(0);
  }, [part.id]);

  const handleCopyOEM = () => {
    void copyText(part.partNumber);
    setCopiedOEM(true);
    setTimeout(() => setCopiedOEM(false), 2000);
  };

  const isDemo = isDemoListing(part.id);
  const [showContacts, setShowContacts] = useState(false);
  const [shared, setShared] = useState(false);
  const [picture, setPicture] = useState(false);
  // «Поделиться»: the phone's own list (WhatsApp, Telegram…) with a link to this very part
  const sharePart = async () => {
    const url = `${location.origin}${partPath(part)}?s=sh`;
    const place = [part.market, part.containerInfo || part.storeLocation].filter(Boolean).join(', ');
    const text = `${partTitle(part, language)}\n${money(part.priceKgs, currency)}${place ? `\n${place}` : ''}`;
    try {
      if (navigator.share) return await navigator.share({ title: part.title, text, url });
    } catch (e: any) {
      if (e?.name === 'AbortError') return; // the visitor closed the list
    }
    await copyText(`${text}\n${url}`);
    setShared(true);
    window.setTimeout(() => setShared(false), 2500);
  };
  const handleRevealPhone = () => {
    if (isDemo) return;
    setIsPhoneRevealed(true);
    setShowContacts(true);
    recordContact('part', part.id, 'call');
  };

  const cleanPhone = part.sellerPhone.replace(/[^0-9]/g, '');
  const sellerWhatsappNumber = part.sellerWhatsapp || cleanPhone;
  const whatsappUrl = `https://wa.me/${sellerWhatsappNumber}?text=${encodeURIComponent(
    partQuestion(language, { title: part.title, partNumber: part.partNumber, priceKgs: part.priceKgs, market: part.market, spot: part.containerInfo || part.storeLocation, storeName: part.storeName })
  )}`;

  // Other listings from the same seller (same phone number)
  const sellerDigits = cleanPhone.slice(-9);
  const sellerParts = allParts
    .filter((p) => p.id !== part.id && sellerDigits.length >= 6 && p.sellerPhone.replace(/[^0-9]/g, '').endsWith(sellerDigits))
    .slice(0, 4);

  // The same number at other sellers, cheapest first
  const offers = sameOemOffers(part, allParts);

  // What fits: the seller's own car and the compatibility table
  const fits = [
    { car: [part.brand, part.model].filter(Boolean).join(' '), years: part.yearRange || '', body: [part.generation, part.bodyCode].filter(Boolean).join(', '), engine: '' },
    ...(part.compatibility || []).map((c) => ({ car: `${c.brand} ${c.model}`, years: c.years || '', body: c.bodyCode || '', engine: c.engine || '' })),
  ].filter((x, i, arr) => x.car && arr.findIndex((y) => y.car === x.car && y.body === x.body && y.years === x.years) === i);
  const maker = brandInfo(part.manufacturer);
  const side = partSide(part);
  const axle = partAxle(part);
  const cart = useCart();
  const inCartNow = cart.some((l) => l.partId === part.id);
  const notes = usePartNotes();
  const [noteDraft, setNoteDraft] = useState(notes[part.id] || '');
  useEffect(() => setNoteDraft(notes[part.id] || ''), [part.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Usually replaced together: matching listings for the same car
  const related = relatedQueries(part).map((q) => ({
    q,
    items: allParts.filter((p) => p.id !== part.id && smartMatch(partHaystack(p), q) && (!part.brand || partFitsModel(p, part.brand, part.model))).sort((a, b) => a.priceKgs - b.priceKgs).slice(0, 2),
  }));
  const deliveryText = !part.deliveryAvailable
    ? 'Только самовывоз'
    : part.deliveryPriceKgs === 0 ? 'Доставка бесплатно' : part.deliveryPriceKgs ? `Доставка ${part.deliveryPriceKgs.toLocaleString('ru-RU')} сом` : 'Есть доставка, цену уточните у продавца';

  // Similar parts: same category for the same car first, then same category, then same car
  const score = (p: AutoPartItem) =>
    (p.category === part.category ? 2 : 0) + (p.brand === part.brand && p.model === part.model ? 2 : p.brand === part.brand ? 1 : 0);
  // «Также ищут»: the part's name with the car, the OEM number, and what similar listings are called
  const alsoSearched = (() => {
    const base = (part.subcategory && part.subcategory !== 'Все' ? part.subcategory : part.title.split(/[,(]/)[0].split(/\s+/).slice(0, 3).join(' ')).trim();
    const car = [part.brand, part.model].filter((x) => x && !/^все/i.test(x)).join(' ');
    const withCar = (x: string) => (car && !x.toLowerCase().includes((part.brand || '').toLowerCase()) ? `${x} ${car}` : x);
    const out = [withCar(base), part.brand && !base.toLowerCase().includes(part.brand.toLowerCase()) && `${base} ${part.brand}`, base, part.partNumber, car && `запчасти ${car}`];
    for (const p of allParts || []) {
      if (p.id === part.id || p.category !== part.category) continue;
      const name = p.title.split(/[,(]/)[0].split(/\s+/).slice(0, 3).join(' ').trim();
      // do not repeat the brand when the name already has it («Фильтр МТЗ», not «Фильтр МТЗ МТЗ»)
      if (name && part.brand) out.push(name.toLowerCase().includes(part.brand.toLowerCase()) ? name : `${name} ${part.brand}`);
    }
    const seen = new Set<string>();
    return out.filter((q): q is string => !!q && q.length > 2).map((q) => q.replace(/\s+/g, ' ').trim()).filter((q) => {
      const k = q.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true;
    }).slice(0, 10);
  })();

  const similarParts = allParts
    .filter((p) => p.id !== part.id && !sellerParts.includes(p) && score(p) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 4);

  return (
    <div {...backdropClose(onClose)} className="fixed inset-0 z-50 flex [align-items:safe_center] justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="kgz-themed relative w-full max-w-5xl bg-neutral-950 border border-neutral-800 rounded-3xl shadow-2xl overflow-hidden my-auto text-white flex flex-col max-h-[92vh]">
        
        {/* Kyrgyz National Gold-Red Ribbon Header */}
        <div className="h-1.5 w-full bg-gradient-to-r from-red-700 via-amber-500 to-red-700 shrink-0" />

        {/* Modal Top Bar */}
        <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between shrink-0 bg-neutral-900/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-500">
              <KochkorMuyuzIcon size={20} />
            </div>
            <div>
              <span className="text-[11px] font-bold text-amber-400 tracking-wider uppercase">
                {isKg ? 'KGzone • Тетик жөнүндө' : 'KGzone • Подробнее о запчасти'}
              </span>
              <div className="text-xs text-neutral-400 flex items-center gap-2 flex-wrap">
                {[
                  part.market,
                  part.containerInfo || part.storeLocation,
                  viewsCount > 0 ? `👁️ ${viewsCount}` : '',
                  (() => {
                    const d = part.createdAt ? new Date(part.createdAt) : null;
                    return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(isKg ? 'ky-KG' : language === 'en' ? 'en-GB' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
                  })(),
                ].filter(Boolean).map((x, i) => (
                  <React.Fragment key={i}>{i > 0 && <span>•</span>}<span>{x}</span></React.Fragment>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors cursor-pointer"
              title="Закрыть"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {/* Main Grid: Gallery & Media Left, Details Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-6 lg:items-start">
            
            {/* LEFT: MEDIA SECTION (PHOTOS & VIDEO) - 7 cols */}
            <div className="lg:col-span-7 lg:col-start-1 lg:row-start-1 space-y-3">
              
              {/* MEDIA DISPLAY CONTAINER */}
                <div {...swipeHandlers} data-no-swipe className="relative rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-800 aspect-4/3 group">
                  <img
                    src={galleryImages[selectedImageIdx] || part.image}
                    alt={part.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-102 cursor-pointer"
                    onClick={() => setIsZoomed(true)}
                  />

                  {/* Stock Pill Badge */}
                  <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-neutral-950/85 backdrop-blur-md border border-emerald-500/50 text-emerald-400 text-xs font-bold flex items-center gap-1.5 shadow-md">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>{part.stockStatus} ({part.stockCount} шт.)</span>
                  </div>

                  {photoArrows('right-3 top-3')}

                  {/* Zoom Hint Button */}
                  <button
                    onClick={() => setIsZoomed(true)}
                    className="absolute bottom-3 right-3 p-2.5 rounded-xl bg-neutral-950/80 backdrop-blur-md border border-neutral-700 text-neutral-200 hover:text-white hover:bg-neutral-900 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                  >
                    <ZoomIn size={14} />
                    <span>{isKg ? 'Чоңойтуу' : 'Увеличить'}</span>
                  </button>
                </div>

              {part.photoCredit && selectedImageIdx === 0 && (
                <p className="text-[10px] text-neutral-500">
                  Фото:{' '}
                  <a
                    href={part.photoCredit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-neutral-300"
                    data-no-i18n
                  >
                    {part.photoCredit.author}
                  </a>
                  , {part.photoCredit.license}, Wikimedia Commons
                </p>
              )}

              {/* THUMBNAIL STRIP */}
              {galleryImages.length > 1 && (
                <div className="flex items-center gap-2 flex-wrap pb-1">
                  {galleryImages.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImageIdx(idx)}
                      className={`relative w-16 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        selectedImageIdx === idx
                          ? 'border-red-500 ring-2 ring-red-500/30'
                          : 'border-neutral-800 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="thumbnail" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* QUICK KEY SPECS BAR */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                <div className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{isKg ? 'Абалы' : 'Состояние'}</span>
                  <span className="font-bold text-amber-400">{part.condition}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{isKg ? 'Кепилдик' : 'Гарантия'}</span>
                  <span className="font-bold text-emerald-400">{part.warrantyDays ? `${part.warrantyDays} ${isKg ? 'күн' : 'дн.'}` : (isKg ? 'Көрсөтүлгөн эмес' : 'Не указана')}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{isKg ? 'Алып келинген' : 'Страна ввоза'}</span>
                  <span className="font-bold text-neutral-200">{part.countryOfImport || (isKg ? 'Көрсөтүлгөн эмес' : 'Не указана')}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{isKg ? 'Жеткирип берүү' : 'Доставка'}</span>
                  <span className="font-bold text-sky-400">{deliveryText}</span>
                </div>
              </div>
            </div>

            {/* RIGHT: DETAILS, COMPATIBILITY & SELLER BOX - 5 cols */}
            <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:row-span-2 space-y-4">
              
              {/* Part Title and OEM Bar */}
              <div>
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-md bg-red-950/70 text-red-400 border border-red-800/80 text-[11px] font-bold">
                    {part.category}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-300 text-[11px] font-semibold">
                    {part.brand} {part.model}
                  </span>
                </div>

                <h2 className="text-lg sm:text-xl font-black text-white leading-snug">
                  {partTitle(part, language)}
                </h2>
                {isDemo && (
                  <p className="mt-2 px-3 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-semibold">{DEMO_NOTICE}</p>
                )}
                {(fits.length > 0 || side || axle) && (
                  <div className="mt-2.5 p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-xs">
                    <div className="font-bold text-emerald-300 mb-1 flex items-center gap-1.5"><Car size={13} />Подходит</div>
                    <ul className="space-y-0.5 text-neutral-200" data-no-i18n>
                      {fits.slice(0, 6).map((x, i) => (
                        <li key={i}><b className="text-white">{x.car}</b>{x.years ? ` · ${x.years}` : ''}{x.body ? ` · кузов ${x.body}` : ''}{x.engine ? ` · двигатель ${x.engine}` : ''}</li>
                      ))}
                      {fits.length > 6 && <li className="text-neutral-400">и ещё {fits.length - 6} — в таблице ниже</li>}
                    </ul>
                    {(side || axle) && (
                      <div className="mt-1.5 flex gap-1.5">
                        {axle && <span className="px-2 py-0.5 rounded bg-neutral-800 font-bold text-white">{AXLE_LABEL[axle]}</span>}
                        {side && <span className="px-2 py-0.5 rounded bg-neutral-800 font-bold text-white">{SIDE_LABEL[side]}</span>}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Interest in this part: views and «в избранном» */}
                {(viewsCount > 0 || (part.favCount || 0) > 0) && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-400">
                    {viewsCount > 0 && <span className="inline-flex items-center gap-1"><Eye size={13} /><b className="text-neutral-200" data-no-i18n>{viewsCount}</b><span>{ruCount(viewsCount, 'просмотр', 'просмотра', 'просмотров')}</span></span>}
                    {(part.favCount || 0) > 0 && <span className="inline-flex items-center gap-1"><Heart size={13} className="text-rose-400" /><b className="text-neutral-200" data-no-i18n>{part.favCount}</b><span>в избранном</span></span>}
                  </div>
                )}

                {/* OEM Copy button */}
                <div className="mt-2.5 flex items-center justify-between p-2.5 rounded-xl bg-neutral-900 border border-neutral-800">
                  <div className="text-xs">
                    <span className="text-neutral-400 mr-2">OEM / Артикул:</span>
                    <span className="font-mono font-bold text-amber-400">{part.partNumber}</span>
                    {part.manufacturer && <span className="ml-2 text-neutral-400">· {isKg ? 'Өндүрүүчү' : 'Производитель'}: <span className="text-white" data-no-i18n>{part.manufacturer}</span></span>}
                    {part.crossNumbers?.length ? (
                      <div className="mt-1 text-neutral-400">{isKg ? 'Кросс-номерлер' : 'Кросс-номера'}: <span className="font-mono text-neutral-200" data-no-i18n>{part.crossNumbers.join(', ')}</span></div>
                    ) : null}
                    {maker && (
                      <div className="mt-1.5 text-neutral-400">О бренде: <span className="text-white font-semibold">{maker.country} · {maker.kind}</span>. {maker.note}</div>
                    )}
                  </div>
                  <button
                    onClick={handleCopyOEM}
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedOEM ? (
                      <>
                        <Check size={13} className="text-emerald-400" />
                        <span className="text-emerald-400">{isKg ? 'Көчүрүлдү' : 'Скопировано'}</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} />
                        <span>{isKg ? 'Көчүрүү' : 'Копировать'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Price Block & Action Buttons */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-neutral-900 to-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-xs text-neutral-400 block">{isKg ? 'Баасы' : 'Стоимость'}</span>
                    <div className="text-2xl sm:text-3xl font-black text-emerald-400">
                      {money(priceSom, currency)}
                    </div>
                    {part.wholesalePriceKgs ? (
                      <div className="text-xs font-bold text-sky-300 mt-0.5">Оптом от {part.wholesaleMinQty || 2} шт: {money(part.wholesalePriceKgs, currency)}</div>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-neutral-400">{moneyOther(priceSom, currency)}</span>
                    {!onRequest && <span className="text-[10px] text-neutral-500 block">курс 1$ = {USD_TO_KGS_RATE} KGS</span>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    onClick={() => {
                      if (onRequest) { handleRevealPhone(); return; }
                      if (guestToSignUp()) return;
                      if (isDemo) { onClose(); onOpenOrder(part); return; }
                      if (!inCartNow) addToCart(part.id);
                      openCart();
                    }}
                    className={`py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${inCartNow ? 'bg-amber-400 hover:bg-amber-300 text-neutral-950' : 'bg-red-600 hover:bg-red-500 text-white shadow-red-950/50'}`}
                  >
                    <Truck size={16} />
                    <span>{onRequest ? (isKg ? 'Баасын сурап көр' : 'Узнать цену') : inCartNow ? 'В корзине — оформить' : 'В корзину'}</span>
                  </button>

                  <a
                    href={isDemo ? undefined : whatsappUrl}
                    aria-disabled={isDemo || undefined}
                    onClick={() => recordContact('part', part.id, 'whatsapp')}
                    target="_blank"
                    rel="noreferrer"
                    className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 transition-all cursor-pointer"
                  >
                    <MessageCircle size={16} />
                    <span>WhatsApp</span>
                  </a>
                </div>
                <button
                  type="button"
                  onClick={sharePart}
                  className="w-full py-2.5 rounded-xl border border-neutral-700 hover:border-amber-400 bg-neutral-800 text-neutral-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Share2 size={15} />
                  <span>{shared ? 'Ссылка скопирована' : 'Поделиться'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPicture(true)}
                  className="w-full py-2.5 rounded-xl border border-neutral-700 hover:border-amber-400 bg-neutral-800 text-neutral-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ImageDown size={15} />
                  <span>Картинка для WhatsApp</span>
                </button>
                {picture && (
                  <ShareImageModal
                    title={part.title}
                    price={somText(part.priceKgs)}
                    place={[part.market, part.containerInfo, part.storeCity].filter(Boolean).join(', ')}
                    photo={part.images?.[0] || part.image}
                    path={partPath(part)}
                    onClose={() => setPicture(false)}
                  />
                )}
                <WhereToGet part={part} isKg={isKg} isDemo={isDemo} phoneRevealed={isPhoneRevealed} onRevealPhone={handleRevealPhone} whatsappUrl={whatsappUrl} onWhatsApp={() => recordContact('part', part.id, 'whatsapp')} onDemo={() => undefined} />
                {part.sellerId && !isDemo && <ReservePart part={part} isKg={isKg} />}
                <DetailAdStrip seed={part.id} />
              </div>

              {/* Warranty, returns, delivery and payment as stated by the seller */}
              <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800/80 text-xs space-y-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-0.5 flex items-center gap-1"><ShieldCheck size={12} />Гарантия и возврат</div>
                  <p className="text-neutral-200">
                    {part.warrantyDays ? `Гарантия ${part.warrantyDays} дн.` : 'Гарантия не указана'}
                    {' · '}
                    {part.returnDays === undefined ? 'условия возврата уточните у продавца' : part.returnDays === 0 ? 'без возврата' : `проверка и возврат — ${part.returnDays} дн.`}
                  </p>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-0.5 flex items-center gap-1"><Truck size={12} />Доставка и оплата</div>
                  <p className="text-neutral-200">
                    {part.pickupAvailable !== false && <>Самовывоз{part.storeLocation || part.containerInfo ? <>: <span data-no-i18n>{placeOf(part)}</span></> : ''}. </>}
                    {deliveryText}.
                    {part.paymentMethods?.length ? <> Оплата: <span data-no-i18n>{part.paymentMethods.join(', ')}</span>.</> : ' Оплата — при получении, по договорённости с продавцом.'}
                  </p>
                </div>
              </div>

              {/* Private note: only this buyer sees it */}
              <div className="p-3 rounded-xl bg-amber-400/5 border border-amber-400/20 text-xs">
                <label className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1 block">📝 Моя заметка (видите только вы)</label>
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  onBlur={() => setPartNote(part.id, noteDraft)}
                  rows={2}
                  maxLength={500}
                  placeholder="Например: звонил, отдаст за 9 000, приехать в субботу"
                  className="w-full px-2.5 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-neutral-100 placeholder:text-neutral-500"
                  data-no-i18n
                />
              </div>

              {showContacts && <ContactModal part={part} language={language} onClose={() => setShowContacts(false)} />}

              <PartQuestions partId={part.id} />

              {/* VERIFIED SELLER & CONTAINER CARD (Requirements 2 & 5) */}
              <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
                  <div className="flex items-center gap-2">
                    <Store size={18} className="text-amber-400" />
                    <div>
                      <h4 className="font-bold text-sm text-white">
                        {part.companyName || part.storeName}
                      </h4>
                      <span className="text-[10px] text-neutral-400 font-semibold flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span>{part.sellerType === 'legal' ? 'Магазин (ИП / ОсОО)' : 'Частный продавец'}</span>
                        {part.sellerOfficial ? <OfficialCompanyBadge /> : part.sellerVerified && <VerifiedSellerBadge withLabel />}
                      </span>
                    </div>
                  </div>

                </div>

                {/* Location and Guide */}
                <div className="space-y-1.5 text-xs text-neutral-300">
                  <div className="flex items-start gap-2">
                    <MapPin size={15} className="text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-white">{part.market}: </span>
                      <span className="text-amber-300 font-semibold">{part.containerInfo || part.storeLocation}</span>
                    </div>
                  </div>

                  {part.directionsGuide && (
                    <div className="p-2.5 rounded-xl bg-neutral-950/80 border border-neutral-800 text-[11px] text-neutral-300 flex items-start gap-2">
                      <Info size={14} className="text-sky-400 shrink-0 mt-0.5" />
                      <span data-no-i18n>{part.directionsGuide}</span>
                    </div>
                  )}
                </div>

                {/* Seller direct phone and payment methods (Click-to-reveal Anti-Spam Drom feature) */}
                <div className="pt-2 border-t border-neutral-800 flex items-center justify-between gap-2 flex-wrap text-xs">
                  {!isPhoneRevealed ? (
                    <button
                      onClick={handleRevealPhone}
                      className="py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-md"
                    >
                      <Phone size={14} />
                      <span>{isKg ? 'Номерди көрсөтүү' : 'Показать номер'}</span>
                      <span className="font-mono text-emerald-200 text-[11px]">
                        {part.sellerPhone.slice(0, 8)}•• ••
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowContacts(true)}
                      className="py-2 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-mono font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Phone size={14} className="text-emerald-300" />
                      <span>{part.sellerPhone}</span>
                    </button>
                  )}

                  {part.paymentMethods?.length ? (
                    <div className="flex items-center gap-1 text-[10px] text-neutral-400">
                      <CreditCard size={12} className="text-amber-400" />
                      <span data-no-i18n>{part.paymentMethods.join(', ')}</span>
                    </div>
                  ) : null}
                </div>
              </div>

            </div>

            {/* LEFT, under the photo (computer); after the buying column on phones */}
            <div className="lg:col-span-7 lg:col-start-1 lg:row-start-2 space-y-4">
              {/* Description */}
              {part.description && (
                <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800/80 text-xs text-neutral-300 leading-relaxed">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    {isKg ? 'Сыпаттамасы' : 'Описание детали от продавца'}
                  </div>
                  <p>{partDescription(part, language)}</p>
                </div>
              )}

              {/* COMPATIBILITY TABLE (Requirement 5) */}
              <div className="p-3.5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <Car size={14} className="text-amber-400" />
                    <span>{isKg ? 'Шайкеш келген унаалар' : 'Таблица совместимости с авто'}</span>
                  </div>
                  <span className="text-[10px] text-neutral-400">по данным продавца</span>
                </div>

                <div className="overflow-x-auto text-[11px]">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-neutral-800 text-neutral-400">
                        <th className="pb-1.5 font-semibold">Марка & Модель</th>
                        <th className="pb-1.5 font-semibold">Кузов / Муун</th>
                        <th className="pb-1.5 font-semibold">Жылдары</th>
                        <th className="pb-1.5 font-semibold">Мотор</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800 text-neutral-200">
                      {part.compatibility && part.compatibility.length > 0 ? (
                        part.compatibility.map((item, idx) => (
                          <tr key={idx} className="hover:bg-neutral-800/40">
                            <td className="py-1.5 font-bold text-white">{item.brand} {item.model}</td>
                            <td className="py-1.5 text-neutral-300">{item.bodyCode || '-'}</td>
                            <td className="py-1.5 font-mono text-amber-300">{item.years}</td>
                            <td className="py-1.5 text-neutral-300">{item.engine || '—'}</td>
                          </tr>
                        ))
                      ) : (
                        <tr className="hover:bg-neutral-800/40">
                          <td className="py-1.5 font-bold text-white">{part.brand} {part.model}</td>
                          <td className="py-1.5 text-neutral-300">{part.bodyCode || part.generation || '-'}</td>
                          <td className="py-1.5 font-mono text-amber-300">{part.yearRange || '—'}</td>
                          <td className="py-1.5 text-neutral-300">—</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Usually replaced together */}
              {related.length > 0 && (
                <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800/80 text-xs">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">Обычно меняют вместе</div>
                  <div className="space-y-1.5">
                    {related.map(({ q, items }) => (
                      <div key={q}>
                        {items.length ? items.map((p) => (
                          <button key={p.id} type="button" onClick={() => onSelectPart?.(p)} className="w-full text-left flex items-center gap-2 p-1.5 rounded-lg hover:bg-neutral-800 cursor-pointer">
                            {p.image && <img src={p.image} alt="" className="w-9 h-9 rounded object-cover shrink-0" />}
                            <span className="flex-1 min-w-0 truncate text-neutral-200" data-no-i18n>{p.title}</span>
                            <span className="font-black text-emerald-400 whitespace-nowrap">{somText(p.priceKgs)}</span>
                          </button>
                        )) : (
                          <div className="flex items-center gap-2 p-1.5 text-neutral-400">
                            <span className="flex-1 capitalize">{q}</span>
                            <span className="text-[10px]">пока нет на сайте</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SIMILAR PARTS BLOCK (Requirement: Похожие объявления) */}
              {similarParts.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-neutral-900/60 border border-neutral-800/80">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-bold text-sm text-white flex items-center gap-2">
                      <Sparkles size={16} className="text-amber-400" />
                      <span>
                        {isKg
                          ? `Окшош тетиктер (${part.brand} ${part.model})`
                          : `Похожие запчасти для ${part.brand} ${part.model}`}
                      </span>
                    </h4>
                    <span className="text-xs text-neutral-400 font-medium">
                      {similarParts.length} {isKg ? 'сунуш' : 'предложения'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {similarParts.map((simPart) => (
                      <div
                        key={simPart.id}
                        onClick={() => {
                          if (onSelectPart) onSelectPart(simPart);
                        }}
                        className="p-3 rounded-2xl bg-neutral-900 border border-neutral-800 hover:border-neutral-700 cursor-pointer transition-all hover:scale-102 flex flex-col justify-between group"
                      >
                        <div>
                          <div className="h-24 rounded-xl overflow-hidden mb-2 bg-neutral-950">
                            <img
                              src={simPart.image}
                              alt={simPart.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          </div>
                          <h5 className="font-bold text-xs text-white line-clamp-2 leading-tight group-hover:text-amber-400 transition-colors">
                            {simPart.title}
                          </h5>
                        </div>
                        <div className="mt-2 pt-2 border-t border-neutral-800 flex items-center justify-between">
                          <span className="font-black text-emerald-400 text-xs">
                            {somText(simPart.priceKgs)}
                          </span>
                          <span className="text-[10px] text-neutral-400 truncate max-w-[80px]">
                            {simPart.market}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. «Также ищут»: ready searches around this part — one tap opens the catalog with it */}
              {alsoSearched.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-neutral-900/60 border border-neutral-800/80">
                  <h4 className="font-bold text-sm text-white flex items-center gap-2 mb-2.5"><Search size={15} className="text-amber-400" /><span>Также ищут</span></h4>
                  <div className="flex flex-wrap gap-2">
                    {alsoSearched.map((q) => (
                      <button key={q} type="button" onClick={() => window.dispatchEvent(new CustomEvent('kgz:parts-search', { detail: { search: q } }))} className="px-3 py-1.5 rounded-full bg-neutral-900 border border-neutral-700 hover:border-amber-400 hover:text-amber-300 text-xs text-neutral-200 cursor-pointer" data-no-i18n>
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>

          {offers.length > 0 && (
            <div className="pt-6 border-t border-neutral-800">
              <h4 className="font-bold text-sm text-white mb-1">
                Этот номер есть ещё у {offers.length} {offers.length === 1 ? 'продавца' : 'продавцов'}: от {offers[0].priceKgs.toLocaleString('ru-RU')} сом
              </h4>
              <p className="text-xs text-neutral-400 mb-3">Сравните цену, состояние и где забрать. Совпадение по OEM и кросс-номерам.</p>
              <div className="divide-y divide-neutral-800 rounded-2xl border border-neutral-800 overflow-hidden">
                {offers.slice(0, 6).map((p) => (
                  <button key={p.id} type="button" onClick={() => onSelectPart?.(p)} className="w-full text-left px-3 py-2.5 bg-neutral-900 hover:bg-neutral-800 flex items-center gap-3 cursor-pointer">
                    <img src={p.image} alt="" loading="lazy" className="w-12 h-10 rounded-md object-cover bg-neutral-950 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-white truncate" data-no-i18n>{p.title}</div>
                      <div className="text-[11px] text-neutral-400 truncate flex items-center gap-1" data-no-i18n>
                        {p.sellerVerified && <VerifiedSellerBadge size={11} />}
                        <span>{[p.storeName || p.companyName, p.storeCity || p.city, p.condition].filter(Boolean).join(' · ')}</span>
                      </div>
                    </div>
                    <div className={`text-sm font-black shrink-0 ${p.priceKgs < part.priceKgs ? 'text-emerald-400' : 'text-white'}`}>{somText(p.priceKgs)}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {part.sellerId && (
            <div className="pt-6 border-t border-neutral-800">
              <SellerContactBlock kind="parts" listingId={part.id} listingTitle={part.title} sellerId={part.sellerId} dark />
            </div>
          )}

          {sellerParts.length > 0 && (
            <div className="pt-6 border-t border-neutral-800">
              <h4 className="font-bold text-sm text-white mb-3">
                {isKg ? 'Бул сатуучунун башка жарыялары' : 'Другие объявления этого продавца'}
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {sellerParts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPart?.(p)}
                    className="text-left p-3 rounded-2xl bg-neutral-900 border border-neutral-800 hover:border-neutral-700 cursor-pointer group"
                  >
                    <div className="h-24 rounded-xl overflow-hidden mb-2 bg-neutral-950">
                      <img src={p.image} alt={p.title} loading="lazy" className="w-full h-full object-cover" />
                    </div>
                    <div className="font-bold text-xs text-white line-clamp-2 group-hover:text-amber-400">{p.title}</div>
                    <div className="font-black text-emerald-400 text-xs mt-1">{somText(p.priceKgs)}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer Note */}
        <div className="px-5 py-3 border-t border-neutral-800 bg-neutral-900/50 flex flex-col sm:flex-row items-center justify-between text-[11px] text-neutral-400 gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-amber-400 shrink-0" />
            <span>{isKg ? 'Кеңеш: тетикти көрүп, текшергенден кийин гана төлөңүз. Алдын ала төлөбөңүз.' : 'Совет: платите только после осмотра детали. Не переводите предоплату незнакомым продавцам.'}</span>
          </div>
          <ReportListingButton kind="part" listingId={part.id} listingTitle={part.title} />
          <button
            onClick={onClose}
            className="text-xs text-neutral-300 hover:text-white font-semibold cursor-pointer underline"
          >
            {isKg ? 'Жабуу' : 'Закрыть просмотр'}
          </button>
        </div>

      </div>

      {/* LIGHTBOX ZOOM MODAL */}
      {isZoomed && (
        <div
          onClick={() => setIsZoomed(false)}
          {...swipeHandlers}
          className="fixed inset-0 z-60 bg-black/95 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            onClick={() => setIsZoomed(false)}
            style={arrowStyle}
            className="absolute top-5 right-5 z-20 p-3 rounded-full cursor-pointer"
          >
            <X size={24} />
          </button>
          <img
            src={galleryImages[selectedImageIdx] || part.image}
            alt={part.title}
            className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl"
          />
          {photoArrows('left-5 top-7')}
          <div style={arrowStyle} className="absolute bottom-5 px-4 py-2 rounded-xl text-xs max-w-[90vw] text-center">
            {part.title} • {isKg ? 'Жабуу үчүн каалаган жерди басыңыз' : 'Нажмите в любое место, чтобы закрыть'}
          </div>
        </div>
      )}
    </div>
  );
};
