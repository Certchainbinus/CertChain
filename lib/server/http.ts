import crypto from 'node:crypto';
import { dbReady, ensureSchema, rateHit } from './db';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

type Handler = (req: Request, ctx: { params: Record<string, string> }) => Promise<Response>;

/** Bungkus handler API: cek database, buat tabel bila perlu, dan ubah error menjadi JSON. */
export function route(fn: Handler) {
  return async (req: Request, ctx: { params: Record<string, string> }) => {
    try {
      if (!dbReady()) throw new HttpError(503, 'Database belum disiapkan di server.');
      await ensureSchema();
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Terjadi kesalahan di server. Coba lagi.' }, 500);
    }
  };
}

export async function body<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, 'Format data tidak valid.');
  }
}

/** Alamat IP hanya dipakai sebagai hash harian untuk batas permintaan, tidak disimpan di log. */
export function ipKey(req: Request, scope: string) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  return `${scope}:${crypto.createHash('sha256').update(`${ip}|${day}|${process.env.DATABASE_URL || ''}`).digest('hex').slice(0, 32)}`;
}

export async function limit(req: Request, scope: string, perMinute: number) {
  if ((await rateHit(ipKey(req, scope))) > perMinute) throw new HttpError(429, 'Terlalu banyak permintaan. Coba lagi sebentar lagi.');
}
