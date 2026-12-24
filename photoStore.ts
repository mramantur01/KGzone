import { put } from '@vercel/blob';
import { AwsClient } from 'aws4fetch';
import { shrinkPhoto } from './shrinkPhoto.ts';

// Photo storage. Cloudflare R2 when its keys are set, otherwise Vercel Blob (the old way).
// The R2 bucket stays private: buyers get the photos through our own address /photo/… (see server.ts).
const r2 = () => {
  const { R2_ACCOUNT_ID: acc, R2_ACCESS_KEY_ID: id, R2_SECRET_ACCESS_KEY: secret, R2_BUCKET: bucket } = process.env;
  if (!acc || !id || !secret || !bucket) return null;
  const base = `${process.env.R2_ENDPOINT || `https://${acc}.r2.cloudflarestorage.com`}/${bucket}`;
  return { base, client: new AwsClient({ accessKeyId: id, secretAccessKey: secret, service: 's3', region: 'auto' }) };
};

// Address the photos are shown at. R2_PUBLIC_URL is only needed if the photos get their own domain later.
const publicBase = () => (process.env.R2_PUBLIC_URL || `${process.env.SITE_URL || 'https://kgzone.kg'}/photo`).replace(/\/+$/, '');

export const r2Ready = () => !!r2();
export const photoStoreReady = () => !!r2() || !!process.env.BLOB_READ_WRITE_TOKEN;

/** Saves one photo and returns its public https address. `name` looks like parts/<uuid>.jpg.
 *  Every photo passes here, so heavy or oversized ones are made lighter automatically. */
export async function storePhoto(name: string, bytes: Buffer, contentType: string): Promise<string> {
  const light = await shrinkPhoto(bytes);
  if (light !== bytes) { // a shrunk photo is always JPEG
    bytes = light; contentType = 'image/jpeg'; name = name.replace(/\.(png|webp)$/, '.jpg');
  }
  const c = r2();
  if (!c) return (await put(name, bytes, { access: 'public', contentType })).url;
  const res = await c.client.fetch(`${c.base}/${name}`, {
    method: 'PUT',
    body: new Uint8Array(bytes),
    headers: { 'content-type': contentType },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`R2 upload failed: ${res.status}`);
  return `${publicBase()}/${name}`;
}

/** "parts/<file>" when the address is a photo of this folder in our own R2 storage, otherwise '' */
export function ownPhotoName(url: string, folder: 'parts' | 'cars'): string {
  const name = url.startsWith(`${publicBase()}/${folder}/`) ? url.slice(publicBase().length + 1) : '';
  return /^(parts|cars)\/[A-Za-z0-9_-]+\.[a-z]+$/.test(name) ? name : '';
}

/** Reads a photo back from R2 (null when R2 is not set up) */
export async function fetchPhoto(name: string): Promise<Response | null> {
  const c = r2();
  return c ? c.client.fetch(`${c.base}/${name}`, { signal: AbortSignal.timeout(10_000) }) : null;
}
