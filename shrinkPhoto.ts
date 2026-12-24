// Shrinks a photo that did not go through the browser (for example one sent to the Telegram bot):
// at most 1600px on the long side, JPEG ~82%, turned the right way up. A small photo is left as it is.
// If anything goes wrong the original bytes are returned, so a listing never loses its photo.
export const PHOTO_MAX_SIDE = 1600;

export async function shrinkPhoto(bytes: Buffer): Promise<Buffer> {
  try {
    const sharp = (await import('sharp')).default;
    const img = sharp(bytes, { failOn: 'none' }).rotate();
    const meta = await img.metadata();
    const big = Math.max(meta.width || 0, meta.height || 0) > PHOTO_MAX_SIDE;
    if (!big && bytes.length < 400_000) return bytes;
    const out = await img
      .resize({ width: PHOTO_MAX_SIDE, height: PHOTO_MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }) // see-through parts of a PNG become white, not black
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    return out.length < bytes.length ? out : bytes;
  } catch (err) {
    console.warn('[Photo] shrink failed, kept the original:', err);
    return bytes;
  }
}
