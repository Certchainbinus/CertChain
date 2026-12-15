import { dbReady, ensureSchema } from '@/lib/server/db';
import { json } from '@/lib/server/http';
import { mailReady } from '@/lib/server/mail';

export const dynamic = 'force-dynamic';

/** Dipakai aplikasi untuk tahu apakah backend sudah aktif. */
export async function GET() {
  let db = false;
  if (dbReady()) {
    try {
      await ensureSchema();
      db = true;
    } catch (e) {
      console.error(e);
    }
  }
  return json({ ok: true, db, blob: !!process.env.BLOB_READ_WRITE_TOKEN, mail: mailReady() });
}
