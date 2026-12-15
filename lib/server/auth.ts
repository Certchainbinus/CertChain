// Login lulusan: kata sandi di-hash dengan scrypt, sesi disimpan di cookie yang ditandatangani HMAC.
import crypto from 'node:crypto';

const COOKIE = 'cc_session';
const WEEK = 7 * 24 * 3600;

const secret = () =>
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(`certchain-session:${process.env.DATABASE_URL || process.env.POSTGRES_URL || ''}`).digest('hex');

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16);
  return `scrypt$${salt.toString('hex')}$${crypto.scryptSync(pw, salt, 32).toString('hex')}`;
}

export function checkPassword(pw: string, stored: string) {
  const [kind, salt, hash] = stored.split('$');
  if (kind !== 'scrypt' || !salt || !hash) return false;
  const got = crypto.scryptSync(pw, Buffer.from(salt, 'hex'), 32);
  const want = Buffer.from(hash, 'hex');
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

export function randomPassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from(crypto.randomBytes(10), (b) => chars[b % chars.length]).join('');
}

const sign = (v: string) => crypto.createHmac('sha256', secret()).update(v).digest('base64url');

export function sessionCookie(email: string) {
  const payload = Buffer.from(JSON.stringify({ e: email, x: Date.now() + WEEK * 1000 })).toString('base64url');
  return `${COOKIE}=${payload}.${sign(payload)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${WEEK}`;
}

export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

/** Email lulusan dari cookie sesi, atau null jika tidak ada atau tidak sah. */
export function sessionEmail(req: Request): string | null {
  const m = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return null;
  const [payload, sig] = m[1].split('.');
  if (!payload || !sig) return null;
  const want = Buffer.from(sign(payload));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  try {
    const { e, x } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return typeof e === 'string' && Date.now() < x ? e : null;
  } catch {
    return null;
  }
}
