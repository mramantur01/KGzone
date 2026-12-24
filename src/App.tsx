/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { placeMatches } from './data/regions';
import { AI_CONSULTANT_ON } from './utils/features';
import { isDemoCabinet, exitDemoCabinet, demoCabinetMode } from './api/demo';
import React, { useState, useMemo, lazy, Suspense } from 'react';
import {
  Car,
  Currency,
  Language,
  UserProfile,
  BuyerOrder,
  SellerIncomingOrder,
  SavedCarCheck,
  SellerStoreProfile,
  AutoPartItem,
  RegisteredUser,
  SiteSettings,
} from './types/car';
import {
  INITIAL_CARS,
  USD_TO_KGS_RATE,
  INITIAL_USER_PROFILE,
  INITIAL_BUYER_ORDERS,
  INITIAL_SELLER_INCOMING_ORDERS,
  INITIAL_SAVED_CARCHECKS,
  INITIAL_SELLER_STORE,
  INITIAL_REGISTERED_USERS,
  INITIAL_SITE_SETTINGS,
  AUTO_PARTS,
} from './data/mockData';
import { Header } from './components/layout/Header';
import { HeroFilter } from './components/cars/HeroFilter';
import { CarCard } from './components/cars/CarCard';
import type { PartsSearchPreset } from './components/account/AccountCabinet';
import { useAuth, isStaff, type Account } from './api/auth';
import { useUnreadMessages } from './api/chat';
import { useRates } from './api/rates';
import { LandingHero } from './components/sections/LandingHero';
import { Footer } from './components/layout/Footer';
import { KyrgyzSectionDivider, KochkorMuyuzIcon, TundukIcon } from './components/ornaments/KyrgyzOrnaments';
import { ShieldCheck, Calculator, Sparkles, SlidersHorizontal, ArrowUpDown } from 'lucide-react';
import { WorkshopBooking } from './types/car';
import { setSiteLanguage } from './i18n/domTranslator';
import { useParts, isDbPart } from './api/parts';
import { parseRoute, setPath, setTitle, carPath, shopPath, TAB_PATHS, type Route } from './seo/routes';

// Address the visitor opened (e.g. /zapchast/... from Google)
const INITIAL_ROUTE: Route = typeof window !== 'undefined' ? parseRoute(window.location.pathname) : { tab: 'cars' };

const TAB_TITLES: Record<string, string> = {
  sellers: 'Продавать запчасти на KGzone — бесплатно',
  markets: 'Рынки и продавцы запчастей',
  advertise: 'Реклама на KGzone',
  special: 'Спецтехника — раздел в разработке',
  farm: 'Сельхозтехника — раздел в разработке',
  request: 'Заявка на запчасть — предложения продавцов',
  cars: 'KGzone — Автомобильный портал Кыргызстана | Автобазар КР',
  parts: 'Автозапчасти в Кыргызстане — новые, б/у и контрактные',
  workshop: 'Автосервис и СТО в Бишкеке',
  promotions: 'Акции и скидки',
  faq: 'Частые вопросы',
  reviews: 'Отзывы автовладельцев',
  news: 'Автоновости Кыргызстана',
  cabinet: 'Личный кабинет',
};
import { useCars, isDbCar } from './api/cars';
import { OrderFeedbackPrompt } from './components/common/OrderFeedbackPrompt';
import { PartsSliderBanner } from './components/sections/PartsSliderBanner';
import { CartAutomation } from './components/cart/CartAutomation';
import { InstallAppPrompt } from './components/common/InstallAppButton';
import { StartChoice } from './components/common/StartChoice';
import { AppRefresh } from './components/common/AppRefresh';
import { MachineryPage } from './components/sections/Machinery';

// Sections and dialogs that are not needed for the first screen load on demand (smaller first download)
const CarCheckModal = lazy(() => import('./components/modals/CarCheckModal').then((m) => ({ default: m.CarCheckModal })));
const CustomsCalculatorModal = lazy(() => import('./components/modals/CustomsCalculatorModal').then((m) => ({ default: m.CustomsCalculatorModal })));
const AddListingModal = lazy(() => import('./components/modals/AddListingModal').then((m) => ({ default: m.AddListingModal })));
const FavoritesModal = lazy(() => import('./components/modals/FavoritesModal').then((m) => ({ default: m.FavoritesModal })));
const PartsSection = lazy(() => import('./components/sections/PartsSection').then((m) => ({ default: m.PartsSection })));
const ReviewsSection = lazy(() => import('./components/sections/ReviewsSection').then((m) => ({ default: m.ReviewsSection })));
const ShopPage = lazy(() => import('./components/sections/ShopPage').then((m) => ({ default: m.ShopPage })));
const FavoritePriceWatch = lazy(() => import('./components/catalog/PriceDropNotice').then((m) => ({ default: m.FavoritePriceWatch })));
const RequestPage = lazy(() => import('./components/sections/RequestPage').then((m) => ({ default: m.RequestPage })));
const AdvertisePage = lazy(() => import('./components/sections/AdvertisePage').then((m) => ({ default: m.AdvertisePage })));
const MarketsPage = lazy(() => import('./components/sections/MarketsPage').then((m) => ({ default: m.MarketsPage })));
const SellersLanding = lazy(() => import('./components/sections/SellersLanding').then((m) => ({ default: m.SellersLanding })));
const LegalSection = lazy(() => import('./components/sections/LegalSection').then((m) => ({ default: m.LegalSection })));
const NewsSection = lazy(() => import('./components/sections/NewsSection').then((m) => ({ default: m.NewsSection })));
const WorkshopSection = lazy(() => import('./components/sections/WorkshopSection').then((m) => ({ default: m.WorkshopSection })));
const FaqSection = lazy(() => import('./components/sections/FaqSection').then((m) => ({ default: m.FaqSection })));
const PromotionsSection = lazy(() => import('./components/sections/PromotionsSection').then((m) => ({ default: m.PromotionsSection })));
const AIConsultantChatbot = lazy(() => import('./components/chatbot/AIConsultantChatbot').then((m) => ({ default: m.AIConsultantChatbot })));
const AuthModal = lazy(() => import('./components/auth/AuthModal').then((m) => ({ default: m.AuthModal })));
const AccountCabinet = lazy(() => import('./components/account/AccountCabinet').then((m) => ({ default: m.AccountCabinet })));

const CarDetailModal = lazy(() => import('./components/modals/CarDetailModal').then((m) => ({ default: m.CarDetailModal })));

const SectionFallback = () => (
  <div className="py-24 flex justify-center" aria-label="Загрузка">
    <div className="w-8 h-8 rounded-full border-4 border-slate-300 border-t-[#C8102E] animate-spin" />
  </div>
);

// Older components still expect the UserProfile shape; build it from the signed-in account
function accountToProfile(a: Account | null): UserProfile {
  return {
    id: a?.id || 'guest',
    name: a?.name || '',
    phone: a ? `+${a.phone}` : '',
    email: a?.email || '',
    city: a?.city || 'Бишкек',
    registeredDate: a ? new Date(a.createdAt).toLocaleDateString('ru-RU') : '',
    avatar: '',
    activeRole: 'seller',
    siteRole: a?.role === 'admin' ? 'owner' : a?.role === 'moderator' ? 'admin' : 'user',
    isOwner: Boolean(a?.isOwner),
    isApprovedAdmin: a?.role === 'admin' || a?.role === 'moderator',
    adminRequestStatus: 'none',
    walletBalanceKgs: 0,
    isPhoneVerified: Boolean(a?.phoneVerified),
    activeAdsCount: 0,
    dealsCount: 0,
    rating: 0,
  };
}

/** Dark from 19:00 to 07:00 by the device clock (the same rule is in index.html) */
const isNightNow = () => { const h = new Date().getHours(); return h >= 19 || h < 7; };
/** The visitor's own pick, if they ever pressed the theme button */
const themeChoice = (): boolean | null => {
  try {
    const saved = localStorage.getItem('kgz-theme-choice');
    return saved ? saved === 'dark' : null;
  } catch { return null; }
};

export default function App() {
  // Listings = approved cars from the database + built-in demo listings (demo edits stay local)
  const storeCars = useCars();
  const [demoCars, setDemoCars] = useState<Car[]>(INITIAL_CARS);
  const cars = useMemo(() => [...storeCars.filter((c) => isDbCar(c.id)), ...demoCars], [storeCars, demoCars]);
  const setCars: React.Dispatch<React.SetStateAction<Car[]>> = (next) =>
    setDemoCars(() => {
      const value = typeof next === 'function' ? next(cars) : next;
      return value.filter((c) => !isDbCar(c.id));
    });
  // Catalog = approved parts from the database + built-in demo listings (demo edits stay local)
  const storeParts = useParts();
  const [demoParts, setDemoParts] = useState<AutoPartItem[]>(AUTO_PARTS);
  const parts = useMemo(() => [...storeParts.filter((p) => isDbPart(p.id)), ...demoParts], [storeParts, demoParts]);
  const setParts: React.Dispatch<React.SetStateAction<AutoPartItem[]>> = (next) =>
    setDemoParts((prev) => {
      const value = typeof next === 'function' ? next(parts) : next;
      return value.filter((p) => !isDbPart(p.id));
    });
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>(INITIAL_REGISTERED_USERS);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(INITIAL_SITE_SETTINGS);
  // Som by default; the visitor's pick of currency is remembered
  const [currency, setCurrencyState] = useState<Currency>(() => {
    try { return localStorage.getItem('kgz-currency') === 'USD' ? 'USD' : 'KGS'; } catch { return 'KGS'; }
  });
  const setCurrency = (next: Currency) => {
    try { localStorage.setItem('kgz-currency', next); } catch { /* storage unavailable */ }
    setCurrencyState(next);
  };
  // The language the visitor picked is remembered; ?lang=kg (Kyrgyz pages for Google) opens the site in Kyrgyz
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window === 'undefined') return 'ru';
    if (new URLSearchParams(window.location.search).get('lang') === 'kg') return 'kg';
    try {
      const saved = localStorage.getItem('kgz-lang');
      if (saved === 'kg' || saved === 'en') return saved;
    } catch { /* storage unavailable */ }
    return 'ru';
  });
  const setLanguage = (next: Language) => {
    try { localStorage.setItem('kgz-lang', next); } catch { /* storage unavailable */ }
    setLanguageState(next);
  };
  // Theme: light by day and dark at night by the visitor's clock, until they press the button themselves
  const [darkMode, setDarkModeState] = useState<boolean>(() => themeChoice() ?? isNightNow());
  const setDarkMode = (next: boolean) => {
    try { localStorage.setItem('kgz-theme-choice', next ? 'dark' : 'light'); } catch { /* storage unavailable */ }
    setDarkModeState(next);
  };
  // An open page switches by itself in the morning and in the evening
  React.useEffect(() => {
    const check = () => { if (themeChoice() === null) setDarkModeState(isNightNow()); };
    const timer = window.setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, []);
  const [selectedCity, setSelectedCity] = useState<string>('Все регионы');
  const [activeTab, setActiveTab] = useState<string>(INITIAL_ROUTE.tab);
  const [partsRoute, setPartsRoute] = useState<Route | null>(INITIAL_ROUTE.tab === 'parts' ? INITIAL_ROUTE : null);
  const [pendingCarId, setPendingCarId] = useState<string | undefined>(INITIAL_ROUTE.carId);
  const [shopId, setShopId] = useState<string | undefined>(INITIAL_ROUTE.sellerId);
  const [requestId, setRequestId] = useState<string | undefined>(INITIAL_ROUTE.requestId);
  // Part pages and the cabinet open a seller's shop through this event
  React.useEffect(() => {
    const onOpen = (e: Event) => {
      const id = (e as CustomEvent).detail?.sellerId;
      if (!id) return;
      setShopId(id);
      setActiveTab('shop');
      setPath(shopPath(id));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('kgz:open-shop', onOpen);
    return () => window.removeEventListener('kgz:open-shop', onOpen);
  }, []);
  React.useEffect(() => {
    const onTab = (e: Event) => setActiveTab((e as CustomEvent<{ tab: string }>).detail.tab);
    window.addEventListener('kgz:open-tab', onTab);
    return () => window.removeEventListener('kgz:open-tab', onTab);
  }, []);
  // "Панель управления" opens the moderation section of the real cabinet
  const [cabinetOpenSection, setCabinetOpenSection] = useState<{ section: 'moderation'; at: number } | undefined>();
  const openControlPanel = () => {
    setCabinetOpenSection({ section: 'moderation', at: Date.now() });
    setActiveTab('cabinet');
    window.scrollTo({ top: 0 });
  };

  // Synchronize dark class on document element
  React.useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Keep <html lang> in sync with the site language (ISO code for Kyrgyz is "ky")
  // and translate the rendered page (see src/i18n/domTranslator.ts)
  React.useEffect(() => {
    document.documentElement.lang = language === 'kg' ? 'ky' : language;
    setSiteLanguage(language);
  }, [language]);

  // Состояния личного кабинета (Покупатель & Продавец)
  const { user: account } = useAuth();
  const staff = isStaff(account);
  const userProfile: UserProfile = useMemo(() => accountToProfile(account), [account]);
  const isAuthenticated = Boolean(account);
  const unreadMessages = useUnreadMessages(isAuthenticated);
  // Official NBKR rate; the whole page re-renders with it once loaded
  const rates = useRates();
  const [buyerOrders, setBuyerOrders] = useState<BuyerOrder[]>(INITIAL_BUYER_ORDERS);
  const [sellerOrders, setSellerOrders] = useState<SellerIncomingOrder[]>(INITIAL_SELLER_INCOMING_ORDERS);
  const [savedChecks, setSavedChecks] = useState<SavedCarCheck[]>(INITIAL_SAVED_CARCHECKS);
  const [sellerStoreProfile, setSellerStoreProfile] = useState<SellerStoreProfile>(INITIAL_SELLER_STORE);

  // Избранное
  const [favorites, setFavorites] = useState<string[]>(() => {
    try { const v = JSON.parse(localStorage.getItem('kgzone-car-favorites') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
  });
  React.useEffect(() => {
    try { localStorage.setItem('kgzone-car-favorites', JSON.stringify(favorites)); } catch { /* storage unavailable */ }
  }, [favorites]);

  // Модальные окна
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);

  React.useEffect(() => {
    if (!pendingCarId) return;
    const car = cars.find((c) => c.id === pendingCarId);
    if (car) { setSelectedCar(car); setPendingCarId(undefined); }
  }, [cars, pendingCarId]);

  // Keep the address bar in sync with the open section / car, so pages can be shared and indexed
  React.useEffect(() => {
    if (activeTab === 'shop') { if (shopId) setPath(shopPath(shopId)); return; }
    if (activeTab === 'request') return; // keeps /zayavka/<id>?k=...
    if (parseRoute(window.location.pathname).tab !== activeTab) setPath(TAB_PATHS[activeTab] || '/');
    if (!selectedCar) setTitle(TAB_TITLES[activeTab] || TAB_TITLES.cars);
  }, [activeTab]);

  React.useEffect(() => {
    if (selectedCar) {
      setPath(carPath(selectedCar));
      setTitle(`${selectedCar.title} — $${selectedCar.priceUsd.toLocaleString('ru-RU')}`);
    } else if (window.location.pathname.startsWith('/avto/')) {
      setPath(TAB_PATHS[activeTab] || '/', true);
      setTitle(TAB_TITLES[activeTab] || TAB_TITLES.cars);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCar]);

  // Back / forward buttons
  React.useEffect(() => {
    const onPop = () => {
      const r = parseRoute(window.location.pathname);
      setActiveTab(r.tab);
      if (r.tab === 'parts') setPartsRoute({ ...r });
      if (r.tab === 'shop') setShopId(r.sellerId);
      if (r.tab === 'request') setRequestId(r.requestId);
      if (r.carId) setPendingCarId(r.carId);
      else setSelectedCar(null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [isCarCheckOpen, setIsCarCheckOpen] = useState(false);
  const [carCheckPlate, setCarCheckPlate] = useState('');
  const [isCustomsCalcOpen, setIsCustomsCalcOpen] = useState(false);
  const [isAddListingOpen, setIsAddListingOpen] = useState(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [isCabinetAuthModalOpen, setIsCabinetAuthModalOpen] = useState(false);
  const [authModalNotice, setAuthModalNotice] = useState<string | null>(null);
  const [authModalInitialTab, setAuthModalInitialTab] = useState<'login' | 'register' | 'owner'>('login');
  const [pendingPostAfterAuth, setPendingPostAfterAuth] = useState(false);
  const [chatReady, setChatReady] = useState(false);
  React.useEffect(() => {
    const start = () => setChatReady(true);
    const w = window as any;
    const id = w.requestIdleCallback ? w.requestIdleCallback(start, { timeout: 4000 }) : setTimeout(start, 2500);
    return () => (w.cancelIdleCallback ? w.cancelIdleCallback(id) : clearTimeout(id));
  }, []);
  const [partsPreset, setPartsPreset] = useState<PartsSearchPreset | null>(null);
  const [partsSellSignal, setPartsSellSignal] = useState(0);

  // Фильтры
  const [filters, setFilters] = useState({
    brand: '',
    model: '',
    yearFrom: '',
    yearTo: '',
    priceFrom: '',
    priceTo: '',
    city: '',
    bodyType: '',
    transmission: '',
    steering: '',
    fuelType: '',
    customs: '',
    typeTab: 'all' as 'all' | 'used' | 'new' | 'green',
  });

  const [sortBy, setSortBy] = useState<'date' | 'priceAsc' | 'priceDesc' | 'yearDesc'>('date');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const isKg = language === 'kg';

  // Переключение избранного
  const toggleFavorite = (id: string) => {
    if (!account) { openAuth('register', isKg ? 'Сакталгандарды колдонуу үчүн катталыңыз же кириңиз.' : 'Чтобы сохранять машины в избранное, зарегистрируйтесь или войдите.'); return; }
    setFavorites((prev) => {
      const exists = prev.includes(id);
      const updated = exists ? prev.filter((i) => i !== id) : [...prev, id];
      showToast(exists ? 'Удалено из избранного' : 'Добавлено в избранное');
      return updated;
    });
  };

  // /kabinet?vladelec opens the owner sign-in (admin password only)
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // ?register (QR code on the paper flyer for sellers) opens the sign-up form
    const tab = params.has('vladelec') ? 'owner' : params.has('register') ? 'register' : null;
    if (!tab) return;
    params.delete('vladelec');
    params.delete('register');
    const qs = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : ''));
    setAuthModalInitialTab(tab);
    setAuthModalNotice(tab === 'register' ? 'Регистрация бесплатная. После неё добавьте свои запчасти — покупатели будут писать вам напрямую.' : null);
    setIsCabinetAuthModalOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openAuth = (tab: 'login' | 'register', notice?: string) => {
    setAuthModalInitialTab(tab);
    setAuthModalNotice(notice || null);
    setIsCabinetAuthModalOpen(true);
  };

  // Header "Личный кабинет": open the cabinet when signed in, otherwise the sign-in window
  const openCabinet = () => {
    if (account) setActiveTab('cabinet');
    else openAuth('login');
  };

  React.useEffect(() => {
    const onAsk = (e: Event) => { const d = (e as CustomEvent).detail; openAuth(d?.tab === 'register' ? 'register' : 'login', d?.notice); };
    window.addEventListener('kgz:open-auth', onAsk);
    return () => window.removeEventListener('kgz:open-auth', onAsk);
  });

  const sellPart = () => {
    if (!account) {
      openAuth('register', 'Чтобы продать запчасть, войдите или зарегистрируйтесь.');
      return;
    }
    setActiveTab('parts');
    setPartsSellSignal((n) => n + 1);
  };

  // Проверка авторизации перед подачей объявления
  const handleTriggerPostAd = () => {
    if (!isAuthenticated || !userProfile || !userProfile.phone) {
      setAuthModalNotice(
        isKg
          ? 'Жарыя берүү үчүн алгач катталыңыз же жеке кабинетиңизге кириңиз.'
          : 'Чтобы подать объявление о продаже авто, пожалуйста, войдите или зарегистрируйтесь.'
      );
      setAuthModalInitialTab('register');
      setPendingPostAfterAuth(true);
      setIsCabinetAuthModalOpen(true);
      return;
    }
    // Если уже авторизован — открываем форму подачи объявления
    setIsAddListingOpen(true);
  };

  // Новое объявление уходит на модерацию и появится в каталоге после одобрения
  const handleCarSubmitted = () => {
    showToast('Объявление отправлено на модерацию');
  };

  // Управление авто в кабинете продавца
  const handleUpdateCarPrice = (carId: string, newPriceUsd: number) => {
    setCars((prev) =>
      prev.map((c) => (c.id === carId ? { ...c, priceUsd: newPriceUsd } : c))
    );
    showToast(`Цена автомобиля обновлена: $${newPriceUsd.toLocaleString()}`);
  };

  const handleToggleCarUrgent = (carId: string) => {
    setCars((prev) =>
      prev.map((c) => (c.id === carId ? { ...c, isUrgent: !c.isUrgent } : c))
    );
  };

  const handleRemoveCar = (carId: string) => {
    if (confirm('Снять объявление с публикации на KGzone?')) {
      setCars((prev) => prev.filter((c) => c.id !== carId));
      showToast('Объявление удалено из каталога');
    }
  };

  // Оформление заказа автозапчасти покупателем
  const handleOrderCreated = (newBuyerOrder: BuyerOrder) => {
    setBuyerOrders((prev) => [newBuyerOrder, ...prev]);

    // Добавляем также продавцу во входящие заказы магазина
    const newSellerOrder: SellerIncomingOrder = {
      id: `ord-s-${Date.now()}`,
      orderNumber: newBuyerOrder.orderNumber,
      date: 'Сегодня, ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      customerName: userProfile.name,
      customerPhone: userProfile.phone,
      partTitle: newBuyerOrder.partTitle,
      partNumber: newBuyerOrder.partNumber,
      priceKgs: newBuyerOrder.priceKgs,
      status: 'Новый',
      deliveryType: newBuyerOrder.deliveryType,
      deliveryAddress: newBuyerOrder.deliveryAddress,
      comment: 'Заказ оформлен онлайн через сайт KGzone',
    };
    setSellerOrders((prev) => [newSellerOrder, ...prev]);
  };

  const handleOpenCarCheckWithPlate = (plate?: string) => {
    setCarCheckPlate(plate || '01 KG 777 AAA');
    setIsCarCheckOpen(true);
  };

  // Фильтрация объявлений
  const filteredCars = useMemo(() => {
    return cars.filter((car) => {
      // Таб типа авто
      if (filters.typeTab === 'green' && !(car.fuelType === 'Электро' || car.fuelType === 'Гибрид')) {
        return false;
      }
      if (filters.typeTab === 'new' && car.mileageKm > 5000) {
        return false;
      }
      if (filters.typeTab === 'used' && car.mileageKm <= 5000) {
        return false;
      }

      // Марка и модель
      if (filters.brand && car.brand !== filters.brand) return false;
      if (filters.model && car.model !== filters.model) return false;

      // Года
      if (filters.yearFrom && car.year < Number(filters.yearFrom)) return false;
      if (filters.yearTo && car.year > Number(filters.yearTo)) return false;

      // Цены
      if (currency === 'USD') {
        if (filters.priceFrom && car.priceUsd < Number(filters.priceFrom)) return false;
        if (filters.priceTo && car.priceUsd > Number(filters.priceTo)) return false;
      } else {
        const carSom = car.priceUsd * USD_TO_KGS_RATE;
        if (filters.priceFrom && carSom < Number(filters.priceFrom)) return false;
        if (filters.priceTo && carSom > Number(filters.priceTo)) return false;
      }

      // Город / Регион
      const activeCityFilter = filters.city || (selectedCity !== 'Все регионы' ? selectedCity : '');
      if (activeCityFilter && !placeMatches(activeCityFilter, car.city)) return false;

      // Параметры
      if (filters.bodyType && car.bodyType !== filters.bodyType) return false;
      if (filters.transmission && car.transmission !== filters.transmission) return false;
      if (filters.steering && car.steering !== filters.steering) return false;
      if (filters.fuelType && car.fuelType !== filters.fuelType) return false;
      if (filters.customs && car.customs !== filters.customs) return false;

      return true;
    });
  }, [cars, filters, selectedCity, currency]);

  // Сортировка
  const sortedCars = useMemo(() => {
    const list = [...filteredCars];
    if (sortBy === 'priceAsc') {
      return list.sort((a, b) => a.priceUsd - b.priceUsd);
    }
    if (sortBy === 'priceDesc') {
      return list.sort((a, b) => b.priceUsd - a.priceUsd);
    }
    if (sortBy === 'yearDesc') {
      return list.sort((a, b) => b.year - a.year);
    }
    return list; // default by date
  }, [filteredCars, sortBy]);

  const favoriteCars = useMemo(() => {
    return cars.filter((c) => favorites.includes(c.id));
  }, [cars, favorites]);

  const handleResetFilters = () => {
    setFilters({
      brand: '',
      model: '',
      yearFrom: '',
      yearTo: '',
      priceFrom: '',
      priceTo: '',
      city: '',
      bodyType: '',
      transmission: '',
      steering: '',
      fuelType: '',
      customs: '',
      typeTab: 'all',
    });
    setSelectedCity('Все регионы');
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans selection:bg-[#C8102E] selection:text-white">
      {isDemoCabinet() && (
        <div className="sticky top-0 z-[60] bg-amber-400 text-neutral-950 text-xs sm:text-sm font-bold px-4 py-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
          <span>{demoCabinetMode() === 'company' ? 'Демо личного кабинета магазина (ИП / ОсОО): данные выдуманы, изменения не сохраняются.' : 'Демо личного кабинета: данные выдуманы, изменения не сохраняются.'}</span>
          <button type="button" onClick={() => exitDemoCabinet()} className="underline cursor-pointer">Выйти из демо</button>
        </div>
      )}
      {/* Toast уведомление */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-xl border border-slate-700 text-xs font-semibold flex items-center gap-2">
          <KochkorMuyuzIcon size={16} color="#FBBF24" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Навигационная панель Drom.kg с орнаментами */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currency={currency}
        setCurrency={setCurrency}
        language={language}
        setLanguage={setLanguage}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        selectedCity={selectedCity}
        setSelectedCity={setSelectedCity}
        favoritesCount={favorites.length}
        userName={account?.name || ''}
        userAvatar={account?.avatarUrl || account?.shop?.logoUrl || ''}
        userIsOwner={Boolean(account?.isOwner)}
        unreadCount={unreadMessages}
        usdRate={rates.usd}
        rateDate={rates.official ? rates.date : ''}
        userSiteRole={userProfile.siteRole}
        isApprovedAdmin={staff}
        onOpenFavorites={() => (account ? setIsFavoritesOpen(true) : openAuth('register', isKg ? 'Сакталгандарды колдонуу үчүн катталыңыз же кириңиз.' : 'Чтобы пользоваться избранным, зарегистрируйтесь или войдите.'))}
        onOpenAddListing={handleTriggerPostAd}
        onOpenCarCheck={() => {
          setCarCheckPlate('01 KG 777 AAA');
          setIsCarCheckOpen(true);
        }}
        onOpenCustomsCalc={() => setIsCustomsCalcOpen(true)}
        onOpenControlPanel={staff ? openControlPanel : undefined}
        onOpenCabinetAuth={openCabinet}
      />

      {/* Основной контент */}
      <main className="flex-1">
        {activeTab === 'cars' && (
          <div>
            {/* Презентационный Landing Hero блок с быстрыми ссылками */}
            <LandingHero
              language={language}
              currency={currency}
              filters={filters}
              setFilters={setFilters}
              totalCarsCount={cars.length}
              onOpenCarCheck={() => {
                setCarCheckPlate('01 KG 777 AAA');
                setIsCarCheckOpen(true);
              }}
              onOpenCustomsCalc={() => setIsCustomsCalcOpen(true)}
              onOpenParts={() => setActiveTab('parts')}
              onPostAd={handleTriggerPostAd}
              onOpenWorkshop={() => setActiveTab('workshop')}
              onSelectCarId={(carId) => {
                const found = cars.find((c) => c.id === carId);
                if (found) {
                  setSelectedCar(found);
                } else {
                  const searchEl = document.getElementById('listings-grid-section');
                  searchEl?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              onExploreCars={() => {
                const searchEl = document.getElementById('listings-grid-section');
                searchEl?.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            {/* Главный блок поиска с фильтрами Drom */}
            <div id="search-catalog-section">
              <HeroFilter
                filters={filters}
                setFilters={setFilters}
                totalCount={sortedCars.length}
                currency={currency}
                language={language}
                onReset={handleResetFilters}
                onOpenCarCheck={() => {
                  setCarCheckPlate('01 KG 777 AAA');
                  setIsCarCheckOpen(true);
                }}
                onOpenCustomsCalc={() => setIsCustomsCalcOpen(true)}
                onOpenParts={() => setActiveTab('parts')}
              />
            </div>

            {/* Быстрые баннеры доверия в кыргызском стиле */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Баннер CarCheck */}
                <div
                  onClick={() => {
                    setCarCheckPlate('01 KG 777 AAA');
                    setIsCarCheckOpen(true);
                  }}
                  className="bg-gradient-to-r from-emerald-900 to-slate-900 rounded-xl p-4 text-white flex items-center justify-between border border-emerald-800 cursor-pointer hover:border-emerald-500 transition-all shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center shadow-xs">
                      <ShieldCheck size={22} />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">
                        {isKg ? 'Унааны сатып алардан мурун текшерүү' : 'Проверка авто перед покупкой'}
                      </h4>
                      <p className="text-xs text-emerald-200">
                        {isKg ? 'VIN жана кузов номерин чечмелөө, эмнени текшерүү керек' : 'Расшифровка VIN и номера кузова, что проверить официально'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-300 hover:underline shrink-0">
                    {isKg ? 'Текшерүү →' : 'Проверить →'}
                  </span>
                </div>

                {/* Баннер Растаможки */}
                <div
                  onClick={() => setIsCustomsCalcOpen(true)}
                  className="bg-gradient-to-r from-amber-950 to-slate-900 rounded-xl p-4 text-white flex items-center justify-between border border-amber-900 cursor-pointer hover:border-amber-500 transition-all shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-amber-600 flex items-center justify-center shadow-xs">
                      <Calculator size={22} />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">
                        {isKg ? 'КР бажы калькулятору (Электро 0%)' : 'Калькулятор растаможки КР (Электро 0%)'}
                      </h4>
                      <p className="text-xs text-amber-200">
                        {isKg ? 'ЕАЭС 2025-2026 тарифтери боюнча так эсеп' : 'Точный расчет пошлин и НДС по сетке ЕАЭС'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-amber-300 hover:underline shrink-0">
                    Рассчитать →
                  </span>
                </div>
              </div>
            </div>

            {/* Платная реклама для покупателей и владельцев авто (примеры, пока нет рекламодателей) */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
              <PartsSliderBanner language={language} place="cars" />
            </div>

            {/* Список объявлений с сортировкой */}
            <div id="listings-grid-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              {/* Строка управления сортировкой */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                    {isKg ? 'Жаңы чыккан автоунаалар' : 'Актуальные объявления'}
                  </h2>
                  <span className="text-xs text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full font-bold">
                    {sortedCars.length}
                  </span>
                </div>

                {/* Сортировка */}
                <div className="flex items-center gap-2 self-start sm:self-auto text-xs">
                  <span className="text-slate-500 flex items-center gap-1">
                    <ArrowUpDown size={13} />
                    {isKg ? 'Иреттөө:' : 'Сортировка:'}
                  </span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#C8102E] cursor-pointer"
                  >
                    <option value="date">По дате добавления</option>
                    <option value="priceAsc">Сначала дешевле</option>
                    <option value="priceDesc">Сначала дороже</option>
                    <option value="yearDesc">Свежие по году</option>
                  </select>
                </div>
              </div>

              {/* Сетка карточек автомобилей */}
              {sortedCars.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-xl border border-slate-200">
                  <KochkorMuyuzIcon size={48} color="#94A3B8" className="mx-auto mb-3" />
                  <h3 className="text-lg font-bold text-slate-800">
                    По вашему запросу ничего не найдено
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Попробуйте смягчить параметры поиска или сбросить фильтры
                  </p>
                  <button
                    onClick={handleResetFilters}
                    className="mt-4 px-4 py-2 bg-[#C8102E] text-white text-xs font-bold rounded-lg hover:bg-[#a60d26] transition-colors cursor-pointer"
                  >
                    Сбросить все фильтры
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {sortedCars.map((car) => (
                    <CarCard
                      key={car.id}
                      car={car}
                      currency={currency}
                      language={language}
                      isFavorite={favorites.includes(car.id)}
                      onToggleFavorite={toggleFavorite}
                      onSelect={(c) => setSelectedCar(c)}
                      onCheckCar={handleOpenCarCheckWithPlate}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Орнаментальный разделитель перед футером */}
            <KyrgyzSectionDivider
              title={isKg ? 'Кыргызстандагы эң ишенимдүү автобазар' : 'Все автомобили Кыргызстана на одном портале'}
              subtitle={isKg ? 'Бишкек, Ош, РИОМ-АВТО, Кудайберген жана бардык облустар' : 'Бишкек, Ош, РИОМ-АВТО, Кудайберген и все области'}
            />
          </div>
        )}

        <Suspense fallback={<SectionFallback />}>
        {/* Раздел автозапчастей */}
        {activeTab === 'parts' && (
          <PartsSection
            currency={currency}
            language={language}
            onOrderCreated={handleOrderCreated}
            onNavigateToCabinet={() => setActiveTab('cabinet')}
            preset={partsPreset}
            route={partsRoute}
            openSellerSignal={partsSellSignal}
            isSignedIn={isAuthenticated}
            onRequireAuth={(notice) => openAuth('register', notice)}
          />
        )}

        {/* Раздел Автосервис & СТО (галерея работ, прайс-лист, онлайн-запись, карта, WhatsApp) */}
        {activeTab === 'workshop' && (
          <WorkshopSection
            currency={currency}
            language={language}
            onBookingSuccess={(booking) => {
              showToast(`Запись #${booking.bookingNumber} на СТО успешно сохранена!`);
            }}
          />
        )}

        {/* Раздел акций и скидок */}
        {activeTab === 'promotions' && (
          <PromotionsSection
            language={language}
            onNavigateToWorkshop={() => setActiveTab('workshop')}
            onApplyPromo={(code) => showToast(`Промокод ${code} скопирован`)}
          />
        )}

        {/* Раздел часто задаваемых вопросов (FAQ) */}
        {activeTab === 'faq' && (
          <FaqSection
            language={language}
          />
        )}

        {/* Раздел отзывов автовладельцев */}
        {activeTab === 'reviews' && (
          <ReviewsSection language={language} />
        )}

        {/* Раздел автоновостей */}
        {activeTab === 'news' && (
          <NewsSection language={language} />
        )}

        {activeTab === 'shop' && shopId && (
          <ShopPage
            sellerId={shopId}
            onOpenPart={(p) => { setPartsRoute({ tab: 'parts', partId: p.id }); setActiveTab('parts'); window.scrollTo({ top: 0 }); }}
          />
        )}

        <Suspense fallback={null}><FavoritePriceWatch /></Suspense>

        {activeTab === 'request' && requestId && <RequestPage requestId={requestId} />}

        {activeTab === 'advertise' && <AdvertisePage language={language} />}

        {(activeTab === 'special' || activeTab === 'farm') && <MachineryPage key={activeTab} kind={activeTab} />}

        {activeTab === 'markets' && <MarketsPage language={language} onOpenParts={() => { setActiveTab('parts'); window.scrollTo({ top: 0 }); }} />}

        {activeTab === 'sellers' && (
          <SellersLanding
            onRegister={() => openAuth('register', 'Регистрация бесплатная. После неё добавьте свои запчасти — покупатели будут писать вам напрямую.')}
            onOpenParts={() => { setActiveTab('parts'); window.scrollTo({ top: 0 }); }}
          />
        )}

        {(activeTab === 'terms' || activeTab === 'privacy') && (
          <LegalSection doc={activeTab} language={language} onSwitch={(d) => { setActiveTab(d); window.scrollTo({ top: 0 }); }} />
        )}

        {/* Единый Личный кабинет (вход, регистрация, управление сайтом и личный профиль) */}
        {activeTab === 'cabinet' && (
          <AccountCabinet
            openSection={cabinetOpenSection}
            cars={cars}
            favoriteCarIds={favorites}
            onToggleCarFavorite={toggleFavorite}
            onSelectCar={(c) => setSelectedCar(c)}
            onOpenAuth={(tab) => openAuth(tab)}
            onSellPart={sellPart}
            onSellCar={handleTriggerPostAd}
            onFindParts={(preset) => {
              setPartsPreset({ ...preset });
              setActiveTab('parts');
              window.scrollTo({ top: 0 });
            }}
          />
        )}
        </Suspense>
      </main>

      <OrderFeedbackPrompt />
      <CartAutomation />
      <StartChoice onOpenParts={() => { setActiveTab('parts'); window.scrollTo({ top: 0 }); }} />
      <InstallAppPrompt />
      <AppRefresh />

      {/* Футер */}
      <Footer
        language={language}
        onOpenCarCheck={() => {
          setCarCheckPlate('01 KG 777 AAA');
          setIsCarCheckOpen(true);
        }}
        onOpenCustomsCalc={() => setIsCustomsCalcOpen(true)}
        onOpenCabinet={() => setActiveTab('cabinet')}
        onOpenParts={() => setActiveTab('parts')}
        onOpenWorkshop={() => setActiveTab('workshop')}
        onOpenFaq={() => setActiveTab('faq')}
        onOpenPromotions={() => setActiveTab('promotions')}
        onOpenControlPanel={staff ? openControlPanel : undefined}
        onOpenLegal={(d) => { setActiveTab(d); window.scrollTo({ top: 0 }); }}
      />

      {/* Модальное окно входа и регистрации в Личный кабинет (в точности как на образце) */}
      {isCabinetAuthModalOpen && (
        <Suspense fallback={null}>
      <AuthModal
        isOpen={isCabinetAuthModalOpen}
        onClose={() => {
          setIsCabinetAuthModalOpen(false);
          setAuthModalNotice(null);
        }}
        notice={authModalNotice}
        initialTab={authModalInitialTab}
        onSuccess={() => {
          showToast('Вы вошли в аккаунт');
          // Continue what the visitor wanted to do before signing in
          if (pendingPostAfterAuth) {
            setPendingPostAfterAuth(false);
            setTimeout(() => setIsAddListingOpen(true), 300);
          } else if (activeTab !== 'parts') {
            setActiveTab('cabinet');
          }
        }}
      />
        </Suspense>
      )}

      {selectedCar && (
        <Suspense fallback={null}>
      <CarDetailModal
        car={selectedCar}
        onClose={() => setSelectedCar(null)}
        currency={currency}
        language={language}
        isFavorite={selectedCar ? favorites.includes(selectedCar.id) : false}
        onToggleFavorite={toggleFavorite}
        onOpenCarCheckWithPlate={handleOpenCarCheckWithPlate}
      />
        </Suspense>
      )}

      {isCarCheckOpen && (
        <Suspense fallback={null}>
      <CarCheckModal
        isOpen={isCarCheckOpen}
        onClose={() => setIsCarCheckOpen(false)}
        language={language}
        initialPlate={carCheckPlate}
      />
        </Suspense>
      )}

      {isCustomsCalcOpen && (
        <Suspense fallback={null}>
      <CustomsCalculatorModal
        isOpen={isCustomsCalcOpen}
        onClose={() => setIsCustomsCalcOpen(false)}
        language={language}
      />
        </Suspense>
      )}

      {isAddListingOpen && (
        <Suspense fallback={null}>
      <AddListingModal
        isOpen={isAddListingOpen}
        onClose={() => setIsAddListingOpen(false)}
        onSubmitted={handleCarSubmitted}
        language={language}
        currentUser={userProfile}
      />
        </Suspense>
      )}

      {isFavoritesOpen && (
        <Suspense fallback={null}>
      <FavoritesModal
        isOpen={isFavoritesOpen}
        onClose={() => setIsFavoritesOpen(false)}
        favorites={favoriteCars}
        currency={currency}
        language={language}
        onRemoveFavorite={toggleFavorite}
        onSelectCar={(car) => setSelectedCar(car)}
      />
        </Suspense>
      )}

      {/* Интеллектуальный AI Автоэксперт / Чат-бот портала */}
      {AI_CONSULTANT_ON && chatReady && (
        <Suspense fallback={null}>
      <AIConsultantChatbot
        language={language}
        onOpenCarCheck={handleOpenCarCheckWithPlate}
        onOpenCustomsCalc={() => setIsCustomsCalcOpen(true)}
        onOpenParts={() => setActiveTab('parts')}
      />
        </Suspense>
      )}
    </div>
  );
}
