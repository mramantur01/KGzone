import { put } from '@vercel/blob';
import { AwsClient } from 'aws4fetch';

// Photo storage. Cloudflare R2 when its keys are set, otherwise Vercel Blob (the old way).
const r2 = () => {
  const { R2_ACCOUNT_ID: acc, R2_ACCESS_KEY_ID: id, R2_SECRET_ACCESS_KEY: secret, R2_BUCKET: bucket, R2_PUBLIC_URL: pub } = process.env;
  if (!acc || !id || !secret || !bucket || !pub) return null;
  return { acc, id, secret, bucket, pub: pub.replace(/\/+$/, '') };
};

export const photoStoreReady = () => !!r2() || !!process.env.BLOB_READ_WRITE_TOKEN;

/** Saves one photo and returns its public https address. `name` looks like parts/<uuid>.jpg */
export async function storePhoto(name: string, bytes: Buffer, contentType: string): Promise<string> {
  const c = r2();
  if (!c) return (await put(name, bytes, { access: 'public', contentType })).url;
  const client = new AwsClient({ accessKeyId: c.id, secretAccessKey: c.secret, service: 's3', region: 'auto' });
  const res = await client.fetch(`${process.env.R2_ENDPOINT || `https://${c.acc}.r2.cloudflarestorage.com`}/${c.bucket}/${name}`, {
    method: 'PUT',
    body: new Uint8Array(bytes),
    headers: { 'content-type': contentType, 'cache-control': 'public, max-age=31536000, immutable' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`R2 upload failed: ${res.status}`);
  return `${c.pub}/${name}`;
}
