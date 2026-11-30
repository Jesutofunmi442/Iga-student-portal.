import { getDownloadURL, ref } from 'firebase/storage';
import { storage } from './firebase';

const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

export async function getSignedStorageUrl(
  bucket: string,
  path: string | null | undefined
): Promise<string | null> {
  if (!path) return null;
  const key = `${bucket}:${path}`;
  const cached = signedUrlCache.get(key);
  if (cached && cached.expiresAt > Date.now() + 60_000) {
    return cached.url;
  }

  try {
    const url = await getDownloadURL(ref(storage, `${bucket}/${path}`));
    signedUrlCache.set(key, {
      url,
      expiresAt: Date.now() + 3000_000,
    });
    return url;
  } catch (err) {
    console.warn(`Unable to resolve Storage URL for ${bucket}/${path}:`, err);
    return null;
  }
}
