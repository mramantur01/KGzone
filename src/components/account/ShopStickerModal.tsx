import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, Download } from 'lucide-react';
import { shopPath } from '../../seo/routes';
import { backdropClose } from '../../utils/backdrop';
import { useBackClose } from '../../utils/backClose';

interface Props {
  sellerId: string;
  name: string;
  place: string;
  onClose: () => void;
}

/** Printed addresses must stay valid: on the technical vercel.app address the site's own domain is used */
const siteBase = () => (/\.vercel\.app$/.test(location.hostname) ? 'https://kgzone.kg' : location.origin);

/** A sheet for the seller's container: «Все мои запчасти на KGzone» with a QR code of their shop page */
async function drawSticker(url: string, name: string, place: string): Promise<string> {
  const QR = (await import('qrcode')).default;
  const code = document.createElement('canvas');
  await QR.toCanvas(code, url, { errorCorrectionLevel: 'M', margin: 1, width: 760, color: { dark: '#111111', light: '#ffffff' } });
  const sheet = document.createElement('canvas');
  sheet.width = 1240;
  sheet.height = 1754; // A4 at 150 dpi
  const g = sheet.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, sheet.width, sheet.height);
  g.fillStyle = '#C8102E';
  g.fillRect(0, 0, sheet.width, 60);
  g.fillRect(0, sheet.height - 60, sheet.width, 60);
  g.textAlign = 'center';
  const line = (text: string, y: number, size: number, color: string, weight = 900) => {
    let px = size;
    do { g.font = `${weight} ${px}px Arial, Helvetica, sans-serif`; px -= 2; } while (g.measureText(text).width > 1100 && px > 24);
    g.fillStyle = color;
    g.fillText(text, sheet.width / 2, y);
  };
  line('KGzone', 190, 84, '#111111');
  line('Все мои запчасти', 330, 100, '#111111');
  line('на KGzone', 445, 100, '#C8102E');
  g.drawImage(code, (sheet.width - 760) / 2, 510);
  line('Наведите камеру телефона на код', 1340, 46, '#C8102E');
  line(name, 1465, 62, '#111111');
  if (place) line(place, 1540, 44, '#444444', 400);
  line(url.replace(/^https?:\/\//, '').replace(/\?.*$/, ''), 1640, 30, '#666666', 400);
  return sheet.toDataURL('image/png');
}

export const ShopStickerModal: React.FC<Props> = ({ sellerId, name, place, onClose }) => {
  const [image, setImage] = useState('');
  const [error, setError] = useState(false);
  useBackClose(true, onClose);
  useEffect(() => {
    drawSticker(`${siteBase()}${shopPath(sellerId)}?s=qr`, name, place).then(setImage).catch(() => setError(true));
  }, [sellerId, name, place]);

  const print = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<!doctype html><title>QR-наклейка KGzone</title><style>@page{size:A4;margin:0}body{margin:0}img{width:100%;display:block}</style><img src="${image}" onload="setTimeout(function(){print()},200)">`);
    w.document.close();
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-3" {...backdropClose(onClose)}>
      <div role="dialog" aria-modal="true" aria-label="QR-наклейка на контейнер" className="w-full max-w-sm max-h-[94vh] overflow-y-auto rounded-2xl bg-white text-slate-900 p-4 space-y-3 shadow-2xl">
        <div className="flex items-center justify-between">
          <b>QR-наклейка на контейнер</b>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X size={18} /></button>
        </div>
        {error ? <p className="text-sm text-red-600">Не удалось сделать наклейку. Попробуйте ещё раз.</p>
          : image ? <img src={image} alt="QR-наклейка на контейнер" className="w-full border border-slate-200 rounded-lg" />
          : <p className="text-sm text-slate-500 py-10 text-center">Готовим наклейку…</p>}
        <p className="text-xs text-slate-500">Распечатайте и повесьте на контейнер: покупатель наведёт камеру и увидит все ваши товары.</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={!image} onClick={print} className="py-2.5 rounded-xl bg-[#C8102E] text-white text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"><Printer size={15} /><span>Распечатать</span></button>
          <a href={image || undefined} download="kgzone-qr.png" className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold flex items-center justify-center gap-1.5"><Download size={15} /><span>Скачать</span></a>
        </div>
      </div>
    </div>,
    document.body
  );
};
