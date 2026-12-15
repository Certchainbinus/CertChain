import { json } from '@/lib/server/http';
import { clearCookie } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function POST() {
  return json({ ok: true }, 200, { 'set-cookie': clearCookie() });
}
