import { getHolder, loginFailed, loginOk } from '@/lib/server/db';
import { HttpError, body, json, limit, route } from '@/lib/server/http';
import { checkPassword, sessionCookie } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

const MAX_FAILS = 5;
const LOCK_SECONDS = 30;

export const POST = route(async (req) => {
  await limit(req, 'login', 20);
  const b = await body<{ email: string; password: string }>(req);
  const email = (b.email || '').trim().toLowerCase();
  const h = await getHolder(email);
  if (h?.locked_until && new Date(h.locked_until).getTime() > Date.now()) {
    throw new HttpError(429, `Terlalu banyak percobaan. Coba lagi dalam ${LOCK_SECONDS} detik.`);
  }
  if (!h || !checkPassword(b.password || '', h.pw_hash)) {
    if (h) await loginFailed(email, LOCK_SECONDS, MAX_FAILS);
    throw new HttpError(401, 'Email atau kata sandi salah.');
  }
  await loginOk(email);
  return json({ ok: true, email, name: h.name }, 200, { 'set-cookie': sessionCookie(email) });
});
