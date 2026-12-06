import { useBackClose } from '../../utils/backClose';
import { CityOptions } from '../common/CityOptions';
import React, { useEffect, useState } from 'react';
import { X, Loader2, User, Building2, Eye, EyeOff, KeyRound, Send, CheckCircle2 } from 'lucide-react';
import { getAuthOptions, login, ownerLogin, register, resetWithCode, sendResetCode, startPhoneCheck, type AccountType } from '../../api/auth';

export { KG_CITIES } from '../../data/regions';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Shown above the form, e.g. "Чтобы подать объявление, войдите" */
  notice?: string | null;
  initialTab?: 'login' | 'register' | 'owner';
  onSuccess?: () => void;
}

const inputCls = 'w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#C8102E] focus:outline-hidden';
const labelCls = 'block text-xs font-bold text-slate-700 mb-1';

export const AuthModal: React.FC<Props> = ({ isOpen, onClose, notice, initialTab = 'login', onSuccess }) => {
  useBackClose(isOpen, onClose);
  const [tab, setTab] = useState<'login' | 'register' | 'forgot' | 'owner'>(initialTab);
  const [ownerKey, setOwnerKey] = useState('');
  const [ownerCode, setOwnerCode] = useState('');
  const [ownerNeedCode, setOwnerNeedCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // login
  const [loginValue, setLoginValue] = useState('');
  const [password, setPassword] = useState('');

  // register
  const [accountType, setAccountType] = useState<AccountType>('individual');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Бишкек');
  const [password2, setPassword2] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyNameEn, setCompanyNameEn] = useState('');
  const [inn, setInn] = useState('');
  const [legalAddress, setLegalAddress] = useState('');
  const [actualAddress, setActualAddress] = useState('');
  const [agree, setAgree] = useState(false);
  // Phone check by Telegram: only when the site has it switched on (off for now)
  const [phoneCheck, setPhoneCheck] = useState(false);
  const [checkId, setCheckId] = useState('');
  const [checkPhone, setCheckPhone] = useState('');
  const [botUrl, setBotUrl] = useState('');
  const [code, setCode] = useState('');
  // Password reset by a Telegram code
  const [resetLogin, setResetLogin] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (isOpen) { setTab(initialTab); setError(null); setInfo(null); }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen) getAuthOptions().then((o) => setPhoneCheck(Boolean(o.phoneCheck))).catch(() => setPhoneCheck(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setPassword('');
      setPassword2('');
      onSuccess?.();
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Ошибка. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  };

  const submitLogin = (e: React.FormEvent) => {
    e.preventDefault();
    run(() => login(loginValue.trim(), password));
  };

  const sendOwner = async (code: string) => {
    setBusy(true);
    setError(null);
    try {
      const user = await ownerLogin(ownerKey.trim(), code);
      if (!user) { setOwnerNeedCode(true); setOwnerCode(''); return; }
      setOwnerKey('');
      setOwnerCode('');
      setOwnerNeedCode(false);
      onSuccess?.();
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Ошибка. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  };
  const submitOwner = (e: React.FormEvent) => {
    e.preventDefault();
    sendOwner(ownerNeedCode ? ownerCode.trim() : '');
  };

  const submitRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== password2) { setError('Пароли не совпадают'); return; }
    if (!agree) { setError('Примите пользовательское соглашение и политику конфиденциальности'); return; }
    if (phoneCheck) {
      if (!checkId || checkPhone !== phone) { setError('Сначала подтвердите телефон: нажмите «Получить код в Telegram».'); return; }
      if (code.replace(/\D/g, '').length !== 6) { setError('Введите 6 цифр кода из Telegram'); return; }
    }
    run(() =>
      register({
        accountType,
        name: name.trim(),
        phone,
        email: email.trim() || undefined,
        password,
        city,
        acceptTerms: agree,
        checkId: phoneCheck ? checkId : undefined,
        code: phoneCheck ? code.replace(/\D/g, '') : undefined,
        company: accountType === 'legal'
          ? { name: companyName.trim(), nameEn: companyNameEn.trim() || undefined, inn: inn.trim(), legalAddress: legalAddress.trim(), actualAddress: actualAddress.trim(), contactPerson: name.trim(), contactPhone: phone, contactEmail: email.trim() }
          : undefined,
      })
    );
  };

  // «Получить код в Telegram»: open the bot; it asks to share the number and sends a code
  const getCode = async () => {
    setError(null);
    if (phone.replace(/\D/g, '').length < 9) { setError('Сначала введите телефон'); return; }
    const win = window.open('', '_blank'); // opened right on the tap, so phones do not block it
    setBusy(true);
    try {
      const r = await startPhoneCheck(phone);
      setCheckId(r.checkId); setCheckPhone(phone); setBotUrl(r.url); setCode('');
      // If the phone blocked the new window, the form stays filled in and shows «Открыть бота» below
      if (win) win.location.href = r.url;
    } catch (err: any) {
      win?.close();
      setError(err?.message || 'Не получилось. Попробуйте ещё раз.');
    } finally { setBusy(false); }
  };

  const submitForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setInfo(null);
    if (!resetSent) {
      if (!resetLogin.trim()) { setError('Введите телефон или почту'); return; }
      setBusy(true);
      try { const r = await sendResetCode(resetLogin.trim()); setInfo(r.message); setResetSent(true); }
      catch (err: any) { setError(err?.message); } finally { setBusy(false); }
      return;
    }
    if (newPassword.length < 8) { setError('Новый пароль: от 8 символов'); return; }
    run(() => resetWithCode(resetLogin.trim(), resetCode.replace(/\D/g, ''), newPassword));
  };

  const passwordInput = (value: string, set: (v: string) => void, placeholder: string, autoComplete: string) => (
    <div className="relative">
      <input
        type={showPassword ? 'text' : 'password'}
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        minLength={tab === 'register' ? 8 : undefined}
        required
        className={`${inputCls} pr-10`}
      />
      <button
        type="button"
        onClick={() => setShowPassword((v) => !v)}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
        aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
      >
        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60] flex [align-items:safe_center] justify-center p-3 bg-black/70 backdrop-blur-xs overflow-y-auto" onClick={onClose}>
      <div className="relative w-full max-w-md bg-white text-slate-900 rounded-2xl shadow-2xl overflow-hidden my-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#C8102E] text-white">
          <span className="font-extrabold text-base">
            {tab === 'register' ? 'Регистрация на KGzone' : tab === 'forgot' ? 'Восстановление пароля' : tab === 'owner' ? 'Вход владельца сайта' : 'Вход в KGzone'}
          </span>
          <button type="button" onClick={onClose} className="p-1.5 rounded-md hover:bg-white/10 cursor-pointer" aria-label="Закрыть">
            <X size={20} />
          </button>
        </div>

        {tab !== 'forgot' && tab !== 'owner' && (
          <div className="grid grid-cols-2 border-b border-slate-200 text-sm font-bold">
            {(['login', 'register'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => { setTab(t); setError(null); }}
                className={`py-3 cursor-pointer ${tab === t ? 'text-[#C8102E] border-b-2 border-[#C8102E]' : 'text-slate-500 hover:text-slate-800'}`}
              >
                {t === 'login' ? 'Вход' : 'Регистрация'}
              </button>
            ))}
          </div>
        )}

        <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
          {notice && <p className="text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-3 py-2">{notice}</p>}

          {tab === 'login' && (
            <form onSubmit={submitLogin} className="space-y-3">
              <div>
                <label className={labelCls}>Телефон или почта</label>
                <input value={loginValue} onChange={(e) => setLoginValue(e.target.value)} placeholder="+996 700 123 456" autoComplete="username" required className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Пароль</label>
                {passwordInput(password, setPassword, 'Ваш пароль', 'current-password')}
              </div>
              {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
              <button type="submit" disabled={busy} className="w-full py-3 bg-[#C8102E] hover:bg-[#a60d26] disabled:opacity-60 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer">
                {busy && <Loader2 size={16} className="animate-spin" />}
                <span>Войти</span>
              </button>
              <button type="button" onClick={() => { setTab('forgot'); setError(null); setInfo(null); }} className="w-full text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer">
                Забыли пароль?
              </button>
              <button type="button" onClick={() => { setTab('owner'); setError(null); }} className="w-full text-xs text-slate-400 hover:text-slate-700 cursor-pointer flex items-center justify-center gap-1">
                <KeyRound size={12} /><span>Я владелец сайта</span>
              </button>
            </form>
          )}

          {tab === 'owner' && (
            <form onSubmit={submitOwner} className="space-y-3">
              <p className="text-sm text-slate-600">Только для владельца KGzone. Введите пароль администратора — тот, что задан в Vercel как ADMIN_TOKEN. Регистрация не нужна.</p>
              <div>
                <label className={labelCls}>Пароль администратора</label>
                {passwordInput(ownerKey, setOwnerKey, 'Пароль администратора', 'current-password')}
              </div>
              {ownerNeedCode && (
                <div>
                  <label className={labelCls}>Код из Telegram</label>
                  <input
                    value={ownerCode}
                    onChange={(e) => setOwnerCode(e.target.value.replace(/D/g, '').slice(0, 6))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="6 цифр"
                    autoFocus
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-lg tracking-[0.4em] font-bold text-center focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <p className="text-xs text-slate-500 mt-1">Мы отправили код вашему Telegram-боту KGzone. Он действует 5 минут.</p>
                  <button type="button" disabled={busy} onClick={() => sendOwner('')} className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer mt-1">
                    Прислать новый код
                  </button>
                </div>
              )}
              {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
              <button type="submit" disabled={busy || !ownerKey.trim() || (ownerNeedCode && ownerCode.length !== 6)} className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer">
                {busy && <Loader2 size={16} className="animate-spin" />}
                <span>Войти как владелец</span>
              </button>
              <button type="button" onClick={() => { setTab('login'); setError(null); }} className="w-full text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer">
                Обычный вход
              </button>
            </form>
          )}

          {tab === 'forgot' && (
            <form onSubmit={submitForgot} className="space-y-3">
              <p className="text-sm text-slate-600">
                Введите телефон — бот <b>@KGzone_bot</b> пришлёт вам код в Telegram. Потом введите код и новый пароль.
              </p>
              <div>
                <label className={labelCls}>Телефон или почта</label>
                <input value={resetLogin} onChange={(e) => { setResetLogin(e.target.value); setResetSent(false); }} placeholder="+996 700 123 456" autoComplete="username" className={inputCls} />
              </div>
              {resetSent && (
                <>
                  <div>
                    <label className={labelCls}>Код из Telegram</label>
                    <input value={resetCode} onChange={(e) => setResetCode(e.target.value)} inputMode="numeric" maxLength={6} placeholder="6 цифр" autoComplete="one-time-code" className={`${inputCls} font-mono tracking-[0.3em]`} />
                  </div>
                  <div>
                    <label className={labelCls}>Новый пароль (не меньше 8 символов)</label>
                    {passwordInput(newPassword, setNewPassword, 'Новый пароль', 'new-password')}
                  </div>
                </>
              )}
              {info && <p className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700">{info}</p>}
              {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
              <button type="submit" disabled={busy} className="w-full py-2.5 bg-slate-900 text-white font-bold text-sm rounded-xl cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2">
                {busy && <Loader2 size={15} className="animate-spin" />}{resetSent ? 'Сменить пароль' : 'Получить код в Telegram'}
              </button>
              <p className="text-[11px] text-slate-500">Telegram не подключён к аккаунту? Напишите администратору сайта — он поможет восстановить доступ.</p>
              <button type="button" onClick={() => setTab('login')} className="w-full text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer">
                Назад ко входу
              </button>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={submitRegister} className="space-y-3">
              <div>
                <span className={labelCls}>Тип аккаунта</span>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { id: 'individual', icon: User, title: 'Физическое лицо', sub: 'Частный продавец или покупатель' },
                    { id: 'legal', icon: Building2, title: 'Юридическое лицо', sub: 'ИП или ОсОО: магазин, разборка' },
                  ] as const).map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setAccountType(o.id)}
                      className={`p-3 rounded-xl border-2 text-left cursor-pointer ${accountType === o.id ? 'border-[#C8102E] bg-red-50' : 'border-slate-200 hover:border-slate-300'}`}
                    >
                      <o.icon size={18} className={accountType === o.id ? 'text-[#C8102E]' : 'text-slate-500'} />
                      <div className="text-xs font-bold mt-1">{o.title}</div>
                      <div className="text-[11px] text-slate-500 leading-tight">{o.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {accountType === 'legal' && (
                <div className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <label className={labelCls}>Название магазина по-русски *</label>
                    <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="ОсОО «...»" required maxLength={160} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Название латиницей (English)</label>
                    <input value={companyNameEn} onChange={(e) => setCompanyNameEn(e.target.value)} placeholder="Например: Japan Motors KG" maxLength={160} className={inputCls} />
                    <p className="mt-1 text-[11px] text-slate-500">Если магазин известен и под английским названием, напишите его здесь. Необязательно.</p>
                  </div>
                  <div>
                    <label className={labelCls}>ИНН *</label>
                    <input value={inn} onChange={(e) => setInn(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="14 цифр" required maxLength={14} className={`${inputCls} font-mono`} />
                  </div>
                  <div>
                    <label className={labelCls}>Юридический адрес</label>
                    <input value={legalAddress} onChange={(e) => setLegalAddress(e.target.value)} maxLength={200} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Фактический адрес (склад, магазин)</label>
                    <input value={actualAddress} onChange={(e) => setActualAddress(e.target.value)} maxLength={200} className={inputCls} />
                  </div>
                  <p className="text-[11px] text-slate-500">После регистрации магазин получит статус «Не подтверждён». Отметка «Проверенный магазин» появится только после проверки администратором.</p>
                </div>
              )}

              <div>
                <label className={labelCls}>{accountType === 'legal' ? 'Контактное лицо *' : 'Имя и фамилия *'}</label>
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={120} className={inputCls} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Телефон *</label>
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+996 700 123 456" autoComplete="tel" required className={`${inputCls} font-mono`} />
                </div>
                <div>
                  <label className={labelCls}>Город *</label>
                  <select value={city} onChange={(e) => setCity(e.target.value)} className={inputCls}>
                    <CityOptions />
                  </select>
                </div>
              </div>
              {/* Phone check by Telegram (shown only when switched on) */}
              {phoneCheck && (
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 space-y-2">
                <div className="text-xs font-bold text-sky-900">Подтвердите телефон через Telegram (бесплатно)</div>
                {checkId && checkPhone === phone ? (
                  <>
                    <p className="text-[11px] text-sky-900">В Telegram нажмите <b>«Старт»</b>, потом <b>«📱 Поделиться номером»</b> — бот пришлёт код. Введите его здесь:</p>
                    <div className="flex gap-2">
                      <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6} placeholder="6 цифр" autoComplete="one-time-code" aria-label="Код из Telegram" className={`${inputCls} font-mono tracking-[0.3em] bg-white`} />
                      {code.replace(/\D/g, '').length === 6 && <CheckCircle2 size={22} className="text-emerald-600 self-center shrink-0" />}
                    </div>
                    <a href={botUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#229ED9] text-[#fff] text-xs font-black"><Send size={13} />Открыть бота @KGzone_bot</a>
                  </>
                ) : (
                  <button type="button" onClick={getCode} disabled={busy} className="w-full py-2.5 rounded-xl bg-[#229ED9] hover:bg-[#1c8cc2] text-[#fff] text-sm font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
                    <Send size={16} />Получить код в Telegram
                  </button>
                )}
                <p className="text-[10px] text-sky-800">Номер в форме должен совпадать с номером вашего Telegram.</p>
              </div>
              )}
              <div>
                <label className={labelCls}>Электронная почта</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="необязательно" autoComplete="email" maxLength={120} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Пароль * (не меньше 8 символов)</label>
                {passwordInput(password, setPassword, 'Придумайте пароль', 'new-password')}
              </div>
              <div>
                <label className={labelCls}>Повторите пароль *</label>
                {passwordInput(password2, setPassword2, 'Ещё раз', 'new-password')}
              </div>
              <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 accent-[#C8102E]" />
                <span>
                  Я принимаю <a href="/pravila" target="_blank" rel="noopener" className="underline font-semibold text-slate-800">пользовательское соглашение</a> и <a href="/konfidencialnost" target="_blank" rel="noopener" className="underline font-semibold text-slate-800">политику конфиденциальности</a>, согласен на обработку моих данных.
                </span>
              </label>
              {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
              <button type="submit" disabled={busy} className="w-full py-3 bg-[#C8102E] hover:bg-[#a60d26] disabled:opacity-60 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer">
                {busy && <Loader2 size={16} className="animate-spin" />}
                <span>Зарегистрироваться</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
