import { getCert } from '@/lib/server/db';
import { HttpError, json, limit, route } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** Data publik untuk halaman verifikasi. NIM, email, dan file tidak ikut dikirim. */
export const GET = route(async (req, { params }) => {
  await limit(req, 'read', 120);
  const c = await getCert(decodeURIComponent(params.id).toUpperCase());
  if (!c) throw new HttpError(404, 'Data sertifikat tidak ada di server.');
  return json({
    id: c.id, name: c.name, program: c.program, type: c.type, institution: c.institution,
    graduatedAt: c.graduated_at, issuedAt: c.issued_at, status: c.status, revokedAt: c.revoked_at, reason: c.reason, txHash: c.tx_hash, block: c.block
  });
});
