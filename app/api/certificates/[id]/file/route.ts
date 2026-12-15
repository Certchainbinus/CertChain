import { getCert } from '@/lib/server/db';
import { HttpError, route } from '@/lib/server/http';
import { sessionEmail } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

/** Unduh PDF asli. Hanya lulusan pemilik sertifikat yang sedang login. */
export const GET = route(async (req, { params }) => {
  const email = sessionEmail(req);
  if (!email) throw new HttpError(401, 'Masuk dulu sebagai lulusan untuk mengunduh file.');
  const c = await getCert(decodeURIComponent(params.id).toUpperCase());
  if (!c || c.email !== email) throw new HttpError(404, 'File tidak ditemukan.');
  if (!c.file_url) throw new HttpError(404, 'File PDF untuk sertifikat ini belum tersimpan di server.');
  return Response.redirect(c.file_url, 302);
});
