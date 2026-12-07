import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Download, Send } from 'lucide-react';
import { backdropClose } from '../../utils/backdrop';
import { useBackClose } from '../../utils/backClose';

export interface ShareImageData {
  title: string;
  price: string;
  /** Market, container, city — one short line */
  place?: string;
  photo?: string;
  /** Address of the listing on the site, e.g. /zapchast/… */
  path: string;
}

/** The picture is saved and forwarded, so it must keep working: the technical vercel.app address is not printed */
const siteBase = () => (/\.vercel\.app$/.test(location.hostname) ? 'https://kgzone.kg' : location.origin);

/** A ready picture of a listing for a WhatsApp status or Instagram: photo, price and a QR code (1080×1350) */
async function drawPicture(d: ShareImageData): Promise<Blob> {
  const url = `${siteBase()}${d.path}?s=sh`;
  const QR = (await import('qrcode')).default;
  const code = document.createElement('canvas');
  await QR.toCanvas(code, url, { errorCorrectionLevel: 'M', margin: 1, width: 280, color: { dark: '#111111', light: '#ffffff' } });
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#C8102E';
  g.fillRect(0, 0, c.width, 110);
  g.fillStyle = '#ffffff';
  g.font = '900 60px Arial, Helvetica, sans-serif';
  g.fillText('KGzone', 40, 76);

  // the whole photo is shown (nothing of the car or part is cut off)
  g.fillStyle = '#e9ebee';
  g.fillRect(0, 110, 1080, 760);
  if (d.photo) {
    try {
      const blob = await (await fetch(d.photo, { cache: 'no-cache' })).blob();
      const img = await createImageBitmap(blob);
      const k = Math.min(1080 / img.width, 760 / img.height);
      g.drawImage(img, (1080 - img.width * k) / 2, 110 + (760 - img.height * k) / 2, img.width * k, img.height * k);
      img.close();
    } catch { /* without the photo the picture still has the price and the code */ }
  }

  const fit = (text: string, width: number) => {
    let t = text;
    while (t.length > 3 && g.measureText(t).width > width) t = t.slice(0, -2);
    return t === text ? t : `${t.trim()}…`;
  };
  g.fillStyle = '#111111';
  g.font = '900 52px Arial, Helvetica, sans-serif';
  g.fillText(fit(d.title, 1000), 40, 950);
  g.fillStyle = '#C8102E';
  g.font = '900 84px Arial, Helvetica, sans-serif';
  g.fillText(fit(d.price, 1000), 40, 1050);
  if (d.place) {
    g.fillStyle = '#555555';
    g.font = '400 36px Arial, Helvetica, sans-serif';
    g.fillText(fit(d.place, 680), 40, 1115);
  }
  g.drawImage(code, 760, 1050);
  g.fillStyle = '#111111';
  g.font = '700 36px Arial, Helvetica, sans-serif';
  g.fillText('Наведите камеру на код', 40, 1210);
  g.fillText('и откройте объявление', 40, 1258);
  g.fillStyle = '#C8102E';
  g.fillText(siteBase().replace(/^https?:\/\//, ''), 40, 1312);
  return await new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/jpeg', 0.9));
}

export const ShareImageModal: React.FC<ShareImageData & { onClose: () => void }> = ({ onClose, title, price, place, photo, path }) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState(false);
  useBackClose(true, onClose);

  useEffect(() => {
    let link = '';
    drawPicture({ title, price, place, photo, path })
      .then((blob) => {
        link = URL.createObjectURL(blob);
        setPreview(link);
        setFile(new File([blob], 'kgzone.jpg', { type: 'image/jpeg' }));
      })
      .catch(() => setError(true));
    return () => { if (link) URL.revokeObjectURL(link); };
  }, [title, price, place, photo, path]);

  const canSend = Boolean(file && navigator.canShare?.({ files: [file] }));
  const send = () => { if (file) navigator.share({ files: [file] }).catch(() => undefined); };

  return createPortal(
    <div className="fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-3" {...backdropClose(onClose)}>
      <div role="dialog" aria-modal="true" aria-label="Картинка объявления" className="w-full max-w-sm max-h-[94vh] overflow-y-auto rounded-2xl bg-white text-slate-900 p-4 space-y-3 shadow-2xl">
        <div className="flex items-center justify-between">
          <b>Картинка объявления</b>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"><X size={18} /></button>
        </div>
        {error ? <p className="text-sm text-red-600">Не удалось сделать картинку. Попробуйте ещё раз.</p>
          : preview ? <img src={preview} alt="Картинка объявления" className="w-full border border-slate-200 rounded-lg" />
          : <p className="text-sm text-slate-500 py-10 text-center">Готовим картинку…</p>}
        <p className="text-xs text-slate-500">Выложите её в статус WhatsApp, в группу или в Instagram.</p>
        <div className={`grid gap-2 ${canSend ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {canSend && <button type="button" onClick={send} className="py-2.5 rounded-xl bg-[#C8102E] text-white text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer"><Send size={15} /><span>Отправить</span></button>}
          <a href={preview || undefined} download="kgzone.jpg" className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold flex items-center justify-center gap-1.5"><Download size={15} /><span>Скачать</span></a>
        </div>
      </div>
    </div>,
    document.body
  );
};
