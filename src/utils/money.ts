import { USD_TO_KGS_RATE } from '../data/mockData';
import type { Currency } from '../types/car';

// A part's price is kept in som; the visitor picks which currency is shown large (top of the page)
const som = (kgs: number) => `${kgs.toLocaleString('ru-RU')} сом`;
const usd = (kgs: number) => `$${Math.round(kgs / USD_TO_KGS_RATE).toLocaleString('ru-RU')}`;

/** The price in the picked currency */
export const money = (kgs: number, currency: Currency) => (currency === 'USD' ? usd(kgs) : som(kgs));
/** The same price in the other currency, for the small line under it */
export const moneyOther = (kgs: number, currency: Currency) => `~ ${currency === 'USD' ? som(kgs) : usd(kgs)}`;
