import { useBackClose } from '../../utils/backClose';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Phone, MessageCircle, Copy, Check, ChevronRight } from 'lucide-react';
import type { AutoPartItem, Language } from '../../types/car';
import { backdropClose } from '../../utils/backdrop';
import { copyText } from '../../utils/copyText';
import { partQuestion } from '../../utils/waMessages';
import { recordContact } from '../../utils/viewHistory';
import { sendReport } from '../../api/reports';
import { qrMatrix, qrPath } from '../../utils/qr';

interface Props {
  part: AutoPartItem;
  language: Language;
  onClose: () => void;
}

/** The seller's number in a window of its own: call, WhatsApp, copy, a QR for the phone, «sold?» */
export const ContactModal: React.FC<Props> = ({ part, language, onClose }) => {
  useBackClose(true, onClose);
  const [copied, setCopied] = useState(false);
  const [sold, setSold] = useState<'idle' | 'ask' | 'busy' | 'done' | 'error'>('idle');
  const digits = part.sellerPhone.replace(/[^0-9]/g, '');
  const matrix = qrMatrix(`tel:+${digits}`);
  const spot = part.containerInfo || part.storeLocation;
  const whatsapp = `https://wa.me/${part.sellerWhatsapp || digits}?text=${encodeURIComponent(
    partQuestion(language, { title: part.title, partNumber: part.partNumber, priceKgs: part.priceKgs, market: part.market, spot, storeName: part.storeName })
  )}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const copy = async () => {
    await copyText(part.sellerPhone);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };
  const reportSold = async () => {
    setSold('busy');
    try {
      await sendReport({ kind: 'part', listingId: part.id, listingTitle: part.title, reason: 'Товар уже продан', comment: '', contact: '' });
      setSold('done');
    } catch {
      setSold('error');
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 bg-black/70" {...backdropClose(onClose)}>
      <div role="dialog" aria-modal="true" aria-label="Контакты продавца" className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl">
        <div className="flex items-start gap-5 p-5 sm:p-6">
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="text-xs sm:text-sm text-slate-500" data-no-i18n>
                {part.companyName || part.storeName}{spot ? ` · ${spot}` : ''}
              </div>
              <button type="button" onClick={onClose} aria-label="Закрыть" className="sm:hidden -mt-1 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X size={20} /></button>
            </div>
            <a href={`tel:+${digits}`} className="block mt-1 mb-4 text-2xl sm:text-3xl font-black tracking-tight" data-no-i18n>{part.sellerPhone}</a>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              <a href={`tel:+${digits}`} className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm flex items-center justify-center gap-1.5">
                <Phone size={15} /><span>Позвонить</span>
              </a>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => recordContact('part', part.id, 'whatsapp')} className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-1.5">
                <MessageCircle size={15} /><span>WhatsApp</span>
              </a>
              <button type="button" onClick={copy} className="col-span-2 px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer">
                {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                <span>{copied ? 'Скопировано' : 'Скопировать'}</span>
              </button>
            </div>
            <div className="mt-4 rounded-xl bg-amber-100 text-amber-900 px-4 py-3 text-sm font-semibold">
              Скажите продавцу: «Я нашёл ваш номер на KGzone»
            </div>
          </div>
          {matrix && (
            <div className="hidden sm:flex flex-col items-center gap-2 w-48 shrink-0">
              <button type="button" onClick={onClose} aria-label="Закрыть" className="self-end p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X size={20} /></button>
              <div className="rounded-2xl border border-slate-200 p-3 text-center">
                <svg viewBox="0 0 33 33" width="150" height="150" shapeRendering="crispEdges" role="img" aria-label="QR-код с номером продавца">
                  <rect width="33" height="33" fill="#fff" />
                  <path d={qrPath(matrix)} fill="#000" />
                </svg>
                <p className="mt-1 text-xs text-slate-500">Наведите камеру телефона, чтобы позвонить</p>
              </div>
            </div>
          )}
        </div>

        <div className="bg-slate-100 px-5 py-3 text-sm text-center">
          {sold === 'done' ? (
            <span className="font-semibold text-emerald-700">Спасибо! Мы спросим у продавца.</span>
          ) : sold === 'ask' || sold === 'busy' || sold === 'error' ? (
            <span className="inline-flex flex-wrap items-center justify-center gap-2">
              <span>{sold === 'error' ? 'Не удалось отправить. Попробуйте ещё раз.' : 'Продавец сказал, что деталь продана?'}</span>
              <button type="button" disabled={sold === 'busy'} onClick={reportSold} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer disabled:opacity-60">Да, сообщить</button>
              <button type="button" onClick={() => setSold('idle')} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">Отмена</button>
            </span>
          ) : (
            <button type="button" onClick={() => setSold('ask')} className="inline-flex items-center gap-1 font-semibold cursor-pointer hover:text-red-600">
              <span>Деталь уже продана? Сообщите нам</span><ChevronRight size={16} />
            </button>
          )}
        </div>
        <div className="px-5 py-2.5 text-xs text-center text-red-700">Не переводите предоплату, пока не увидели деталь</div>
      </div>
    </div>,
    document.body
  );
};
