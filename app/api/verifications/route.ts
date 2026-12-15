import { insertVerification } from '@/lib/server/db';
import { HttpError, body, json, limit, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

const VIA = ['QR', 'ID', 'PDF', 'tautan'];
const RESULT = ['valid', 'dicabut', 'tidak'];

/** Catat pemeriksaan sertifikat. Dibatasi per IP, dan alamat IP tidak disimpan di log. */
export const POST = route(async (req) => {
  await limit(req, 'verify', 30);
  const b = await body<{ id: string | null; q: string; via: string; result: string }>(req);
  if (!VIA.includes(b.via) || !RESULT.includes(b.result)) throw new HttpError(400, 'Data pemeriksaan tidak valid.');
  const id = b.id && /^CERT-\d{4}-\d{3,5}$/.test(b.id) ? b.id : null;
  await insertVerification(id, String(b.q || '').slice(0, 80), b.via, b.result);
  return json({ ok: true }, 201);
});
