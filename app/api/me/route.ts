import { certsByEmail, getHolder, verificationsFor } from '@/lib/server/db';
import { HttpError, json, route } from '@/lib/server/http';
import { sessionEmail } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

/** Data lulusan yang sedang login: sertifikat miliknya dan riwayat pemeriksaannya. */
export const GET = route(async (req) => {
  const email = sessionEmail(req);
  if (!email) throw new HttpError(401, 'Sesi berakhir. Silakan masuk lagi.');
  const h = await getHolder(email);
  if (!h) throw new HttpError(401, 'Akun tidak ditemukan.');
  const certs = await certsByEmail(email);
  const checks = certs.length ? await verificationsFor(certs.map((c) => c.id as string)) : [];
  return json({
    email,
    name: h.name,
    certs: certs.map((c) => ({
      id: c.id, name: c.name, nim: c.nim, email: c.email, program: c.program, type: c.type, institution: c.institution, issuer: c.issuer,
      graduatedAt: c.graduated_at, issuedAt: c.issued_at, status: c.status, revokedAt: c.revoked_at, reason: c.reason,
      docHash: c.doc_hash, txHash: c.tx_hash, block: c.block, hasFile: !!c.file_url
    })),
    checks: checks.map((v) => ({ id: v.cert_id, q: v.query, via: v.via, result: v.result, at: v.at }))
  });
});
