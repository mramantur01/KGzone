import { useSyncExternalStore } from 'react';
import { call } from './admin';

// Signed-in account. The session itself is an httpOnly cookie set by the server,
// so nothing secret is stored in the browser.

export type AccountType = 'individual' | 'legal';
export type UserRole = 'user' | 'moderator' | 'admin';
export type CompanyStatus = 'unverified' | 'pending' | 'verified' | 'needs_docs' | 'rejected' | 'blocked';

export interface CompanyProfile {
  name: string;
  nameEn?: string;
  inn: string;
  legalAddress: string;
  actualAddress: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  bankDetails: string;
  status: CompanyStatus;
  statusComment?: string;
  submittedAt?: string;
  reviewedAt?: string;
}

export interface GarageCar {
  id: string;
  brand: string;
  model: string;
  generation?: string;
  year?: number;
  vin?: string;
  mileage?: number;
  oilChangeMileage?: number;
  oilInterval?: number;
  insuranceUntil?: string; // YYYY-MM-DD
  inspectionUntil?: string; // YYYY-MM-DD
}

export interface ShopBranch { name: string; address: string; phone: string }
export interface ShopInfo {
  about: string; market: string; container: string; address: string; hours: string; mapUrl: string;
  /** Companies: logo, banner and extra points of sale */
  logoUrl?: string; bannerUrl?: string; branches?: ShopBranch[];
}

export interface Account {
  id: string;
  accountType: AccountType;
  name: string;
  phone: string;
  email: string;
  city: string;
  role: UserRole;
  blocked: boolean;
  phoneVerified: boolean;
  createdAt: string;
  lastLoginAt?: string;
  company?: CompanyProfile;
  garage: GarageCar[];
  telegramLinked?: boolean;
  termsAcceptedAt?: string;
  verifiedSeller?: boolean;
  /** Staff powers (only for site staff) */
  perms?: string[];
  /** The site owner (signed in with the admin password): full control, own badge */
  isOwner?: boolean;
  /** Crown given by the site rules or by an admin */
  verifiedBy?: 'auto' | 'admin';
  /** An admin took the crown off: the rules do not give it back */
  verifiedLocked?: boolean;
  shop?: ShopInfo;
  lastSeenAt?: string;
  /** Profile photo or shop logo */
  avatarUrl?: string;
}

export const COMPANY_STATUS_LABELS: Record<CompanyStatus, string> = {
  unverified: 'Не подтверждена',
  pending: 'На проверке',
  verified: 'Подтверждена',
  needs_docs: 'Требуются дополнительные документы',
  rejected: 'Отклонена',
  blocked: 'Временно заблокирована',
};

export const formatPhone = (digits: string) =>
  digits.startsWith('996') && digits.length === 12
    ? `+996 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`
    : `+${digits}`;

interface AuthState {
  user: Account | null;
  loading: boolean;
}

let state: AuthState = { user: null, loading: true };
const listeners = new Set<() => void>();
const set = (next: Partial<AuthState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export async function refreshMe() {
  try {
    const r = await call<{ user: Account | null }>('/api/auth/me');
    set({ user: r.user, loading: false });
  } catch {
    set({ loading: false });
  }
}

let started = false;
export function useAuth(): AuthState {
  if (!started) { started = true; refreshMe(); }
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => state,
    () => state
  );
}

export const isStaff = (u: Account | null) => Boolean(u?.perms?.length);
/** Signed in right now (for actions outside React components) */
export const isSignedIn = () => Boolean(state.user);

const withUser = async (p: Promise<{ user: Account }>) => {
  const r = await p;
  set({ user: r.user });
  return r.user;
};

export interface RegisterInput {
  accountType: AccountType;
  name: string;
  phone: string;
  email?: string;
  password: string;
  city: string;
  company?: Partial<CompanyProfile>;
  acceptTerms: boolean;
  /** Phone check by Telegram: the check id and the 6-digit code the bot sent */
  checkId?: string;
  code?: string;
}

/** Sign-up settings from the server (is the Telegram phone check on?) */
export const getAuthOptions = () => call<{ phoneCheck: boolean }>('/api/auth/options');
/** Starts the phone check: returns the bot link the person opens in Telegram */
export const startPhoneCheck = (phone: string) => call<{ checkId: string; url: string }>('/api/auth/phone-check', { method: 'POST', body: JSON.stringify({ phone }) });
/** Password reset: the bot sends a code (if Telegram is linked), then a new password with that code */
export const sendResetCode = (login: string) => call<{ message: string }>('/api/auth/forgot/telegram', { method: 'POST', body: JSON.stringify({ login }) });
export const resetWithCode = (login: string, code: string, password: string) =>
  withUser(call('/api/auth/forgot/reset', { method: 'POST', body: JSON.stringify({ login, code, password }) }));

export const register = (input: RegisterInput) =>
  withUser(call('/api/auth/register', { method: 'POST', body: JSON.stringify(input) }));

export const login = (loginValue: string, password: string) =>
  withUser(call('/api/auth/login', { method: 'POST', body: JSON.stringify({ login: loginValue, password }) }));

export async function logout() {
  await call('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
  set({ user: null });
}

export const updateProfile = (patch: Partial<Pick<Account, 'name' | 'city' | 'email' | 'avatarUrl'>> & { company?: Partial<CompanyProfile>; shop?: ShopInfo }) =>
  withUser(call('/api/auth/me', { method: 'PATCH', body: JSON.stringify(patch) }));

export const changePassword = (current: string, next: string) =>
  call('/api/auth/password', { method: 'POST', body: JSON.stringify({ current, next }) });

export const forgotPassword = () => call('/api/auth/forgot', { method: 'POST' });

export const submitCompanyForReview = () => withUser(call('/api/auth/company/submit', { method: 'POST' }));

export const saveGarage = (garage: GarageCar[]) =>
  withUser(call('/api/auth/garage', { method: 'PUT', body: JSON.stringify({ garage }) }));

/** Site owner: sign in with the admin password only */
/** Owner sign-in. Returns null when a Telegram code was sent and has to be entered (second step). */
export const ownerLogin = async (adminToken: string, code = ''): Promise<Account | null> => {
  const r = await call<{ user?: Account; needCode?: boolean }>('/api/auth/owner-login', { method: 'POST', body: JSON.stringify({ adminToken, code }) });
  if (r.needCode || !r.user) return null;
  set({ user: r.user });
  return r.user;
};

export const claimAdmin = (adminToken: string) =>
  withUser(call('/api/auth/claim-admin', { method: 'POST', body: JSON.stringify({ adminToken }) }));

// Telegram notifications: returns the t.me link that connects this account to the bot
export const getTelegramLink = () => call<{ url: string }>('/api/telegram/link', { method: 'POST' }).then((r) => r.url);
export const unlinkTelegram = () => withUser(call('/api/telegram/link', { method: 'DELETE' }));

export async function deleteAccount(password: string) {
  await call('/api/auth/me', { method: 'DELETE', body: JSON.stringify({ password }) });
  set({ user: null });
}
