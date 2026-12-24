import { USD_TO_KGS_RATE } from '../data/mockData';
import type { Currency } from '../types/car';

// A part's price is kept in som; the visitor picks which currency is shown large (top of the page)
// Price 0 = "price on request" (imported price lists where the seller gives the price by phone)
export const ON_REQUEST = 'Цена по запросу';
export const isOnRequest = (kgs: number | undefined | null) => !(Number(kgs) > 0);

const som = (kgs: number) => `${kgs.toLocaleString('ru-RU')} сом`;
const usd = (kgs: number) => `$${Math.round(kgs / USD_TO_KGS_RATE).toLocaleString('ru-RU')}`;

/** The price in the picked currency */
export const money = (kgs: number, currency: Currency) => (isOnRequest(kgs) ? ON_REQUEST : currency === 'USD' ? usd(kgs) : som(kgs));
/** The same price in the other currency, for the small line under it */
export const moneyOther = (kgs: number, currency: Currency) => (isOnRequest(kgs) ? '' : `~ ${currency === 'USD' ? som(kgs) : usd(kgs)}`);
/** Price in som for plain text (page titles, messages) */
export const somText = (kgs: number) => (isOnRequest(kgs) ? ON_REQUEST : som(kgs));
