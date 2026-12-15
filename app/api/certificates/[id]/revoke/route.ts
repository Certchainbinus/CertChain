import { getCert, markRevoked } from '@/lib/server/db';
import { HttpError, body, json, limit, route } from '@/lib/server/http';
import { verifyRevoked } from '@/lib/server/onchain';

export const dynamic = 'force-dynamic';

const REASONS = ['Koreksi data', 'Dokumen salah', 'Pelanggaran akademik'];

/** Simpan alasan pencabutan setelah transaksi revokeCertificate masuk blok. */
export const POST = route(async (req, { params }) => {
  await limit(req, 'revoke', 30);
  const id = decodeURIComponent(params.id).toUpperCase();
  const b = await body<{ txHash: string; reason: string }>(req);
  if (!REASONS.includes(b.reason)) throw new HttpError(400, 'Alasan pencabutan tidak valid.');
  if (!(await getCert(id))) throw new HttpError(404, 'Data sertifikat tidak ada di server.');
  const r = await verifyRevoked(b.txHash, id);
  await markRevoked(id, r.revokedAt, b.txHash, b.reason);
  return json({ ok: true });
});
