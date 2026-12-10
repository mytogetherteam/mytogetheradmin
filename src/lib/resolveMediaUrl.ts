import { config } from '@/config/config';

/** Same public file host the customer app uses when a photo is stored as a key. */
const DEFAULT_S3_BASE =
  'https://my-together-moonlight201.s3.ap-southeast-1.amazonaws.com';

function cdnBase(): string {
  return ((import.meta.env.VITE_CDN_URL as string) || '').replace(/\/+$/, '');
}

/** Build a loadable URL for a stored file key, an upload path, or an absolute URL. */
export function resolveMediaUrl(path?: string | null): string | undefined {
  if (path == null || typeof path !== 'string') return undefined;
  const p = path.trim();
  if (!p) return undefined;

  const cdnUrl = cdnBase();
  const s3Pattern = 'my-together-moonlight201.s3';

  if (p.includes(s3Pattern)) {
    try {
      const parsed = new URL(p);
      const pathname = parsed.pathname.startsWith('/')
        ? parsed.pathname.substring(1)
        : parsed.pathname;
      return cdnUrl ? `${cdnUrl}/${pathname}` : p;
    } catch {
      // ignore
    }
  }

  if (p.startsWith('http://') || p.startsWith('https://')) return p;

  const key = p.replace(/^\/+/, '');
  if (key.startsWith('uploads/')) {
    const api = (config.apiBaseUrl || '').replace(/\/$/, '');
    return api ? `${api}/${key}` : `/${key}`;
  }

  const base = cdnUrl || DEFAULT_S3_BASE;
  return `${base}/${key}`;
}
