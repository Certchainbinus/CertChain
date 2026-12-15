import { nextSeq } from '@/lib/server/db';
import { body, json, limit, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** ID sertifikat dari nomor urut di database, supaya dua staf tidak mendapat ID yang sama. */
export const POST = route(async (req) => {
  await limit(req, 'id', 60);
  const { min } = await body<{ min?: number }>(req);
  const year = new Date().getFullYear();
  const n = await nextSeq(year, Math.min(Math.max(1, Math.floor(Number(min) || 1)), 99999));
  return json({ id: `CERT-${year}-${String(n).padStart(3, '0')}` });
});
