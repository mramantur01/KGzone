import { call } from './admin';

/** A car service (СТО) card. Clients book by WhatsApp or by phone — no booking on the site. */
export interface Workshop {
  id: string;
  name: string;
  city: string;
  address: string;
  hours: string;
  phone: string;
  whatsapp: string;
  mapUrl?: string;
  about?: string;
  photo?: string;
  services: { title: string; priceFrom?: number }[];
  hidden?: boolean;
  createdAt: string;
  updatedAt: string;
  /** Cards added by a company itself: who added it and the owner's check */
  ownerId?: string;
  ownerName?: string;
  status?: 'pending' | 'approved' | 'rejected';
  rejectReason?: string;
}
export type WorkshopInput = Omit<Workshop, 'id' | 'createdAt' | 'updatedAt' | 'ownerId' | 'ownerName' | 'status' | 'rejectReason'>;

export const getWorkshops = () => call<{ workshops: Workshop[]; types: string[] }>('/api/workshops');
export const getAllWorkshops = () => call<{ workshops: Workshop[]; types: string[] }>('/api/admin/workshops', {}, true);
export const addWorkshop = (w: WorkshopInput) => call<{ workshop: Workshop }>('/api/admin/workshops', { method: 'POST', body: JSON.stringify(w) }, true);
export const editWorkshop = (id: string, w: Partial<WorkshopInput>) =>
  call<{ workshop: Workshop }>(`/api/admin/workshops/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(w) }, true);
export const setWorkshopStatus = (id: string, status: 'approved' | 'rejected', reason?: string) =>
  call<{ workshop: Workshop }>(`/api/admin/workshops/${encodeURIComponent(id)}/status`, { method: 'POST', body: JSON.stringify({ status, reason }) }, true);

/** A company's own cards (cabinet → «Мой автосервис (СТО)») */
export const getMyWorkshops = () => call<{ workshops: Workshop[]; types: string[] }>('/api/my/workshops');
export const addMyWorkshop = (w: WorkshopInput) => call<{ workshop: Workshop }>('/api/my/workshops', { method: 'POST', body: JSON.stringify(w) });
export const editMyWorkshop = (id: string, w: Partial<WorkshopInput>) =>
  call<{ workshop: Workshop }>(`/api/my/workshops/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(w) });
export const removeMyWorkshop = (id: string) => call(`/api/my/workshops/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const removeWorkshop = (id: string) => call(`/api/admin/workshops/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);

/** WhatsApp link with a ready message: «Здравствуйте! Хочу записаться: …» */
export function workshopWhatsApp(w: Workshop, service?: string, car?: string) {
  const text = [
    `Здравствуйте! Хочу записаться${service ? `: ${service}` : ''}.`,
    car ? `Моя машина: ${car}.` : '',
    'Когда можно приехать? (нашёл вас на KGzone)',
  ].filter(Boolean).join(' ');
  return `https://wa.me/${w.whatsapp || w.phone}?text=${encodeURIComponent(text)}`;
}
export const workshopPhone = (w: Workshop) => `+${w.phone}`;
