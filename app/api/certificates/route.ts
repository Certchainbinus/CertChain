import crypto from 'node:crypto';
import { getCert, getHolder, insertCert, insertHolder } from '@/lib/server/db';
import { HttpError, body, json, limit, route } from '@/lib/server/http';
import { hashPassword, randomPassword } from '@/lib/server/auth';
import { issuedMail, sendMail } from '@/lib/server/mail';
import { verifyIssued } from '@/lib/server/onchain';

export const dynamic = 'force-dynamic';

interface Input {
  id: string; txHash: string; name: string; nim: string; email: string; program: string;
  type: string; graduatedAt: string; institution: string; fileUrl?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Simpan data pelengkap sertifikat setelah transaksi penerbitan masuk blok.
 * Server memeriksa transaksi di kontrak dan mencocokkan hash file PDF dengan hash yang tercatat.
 */
export const POST = route(async (req) => {
  await limit(req, 'cert', 30);
  const b = await body<Input>(req);
  const name = (b.name || '').trim();
  const email = (b.email || '').trim().toLowerCase();
  if (!/^CERT-\d{4}-\d{3,5}$/.test(b.id || '')) throw new HttpError(400, 'ID sertifikat tidak valid.');
  if (name.length < 2 || name.length > 100) throw new HttpError(400, 'Nama penerima tidak valid.');
  if (!/^\d{10}$/.test(b.nim || '')) throw new HttpError(400, 'NIM harus 10 digit.');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Email penerima tidak valid.');
  if (!['Ijazah', 'Transkrip'].includes(b.type)) throw new HttpError(400, 'Jenis dokumen tidak valid.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.graduatedAt || '')) throw new HttpError(400, 'Tanggal lulus tidak valid.');
  if (!b.program || !b.institution) throw new HttpError(400, 'Program studi dan institusi wajib diisi.');
  if (await getCert(b.id)) throw new HttpError(409, 'Data sertifikat ini sudah tersimpan.');

  const onchain = await verifyIssued(b.txHash, b.id);

  // File harus berada di Vercel Blob dan isinya sama persis dengan hash yang dicatat di kontrak.
  let fileUrl: string | null = null;
  if (b.fileUrl) {
    let u: URL;
    try {
      u = new URL(b.fileUrl);
    } catch {
      throw new HttpError(400, 'Lokasi file tidak valid.');
    }
    if (u.protocol !== 'https:' || !u.hostname.endsWith('.public.blob.vercel-storage.com')) throw new HttpError(400, 'Lokasi file tidak dikenal.');
    const buf = Buffer.from(await (await fetch(u, { cache: 'no-store' })).arrayBuffer());
    if (crypto.createHash('sha256').update(buf).digest('hex') !== onchain.docHash) throw new HttpError(400, 'Isi file tidak sama dengan hash yang tercatat di blockchain.');
    fileUrl = u.toString();
  }

  await insertCert({
    id: b.id, docHash: onchain.docHash, issuer: onchain.issuer, institution: b.institution.trim(), name, nim: b.nim, email,
    program: b.program, type: b.type, graduatedAt: b.graduatedAt, issuedAt: onchain.issuedAt, txHash: b.txHash, block: onchain.block, fileUrl
  });

  // Akun lulusan dibuat otomatis saat sertifikat pertamanya terbit.
  let password: string | undefined;
  if (!(await getHolder(email))) {
    password = randomPassword();
    await insertHolder(email, name, hashPassword(password));
  }
  const origin = new URL(req.url).origin;
  const emailed = await sendMail(
    email,
    `${b.type} Anda sudah tercatat di CertChain (${b.id})`,
    issuedMail({ name, type: b.type, id: b.id, institution: b.institution, link: `${origin}/v/${b.id}`, origin, password, email })
  );
  // Jika email gagal terkirim, kata sandi sementara ditampilkan sekali ke staf kampus untuk diserahkan langsung.
  return json({ ok: true, holderCreated: !!password, emailed, tempPassword: password && !emailed ? password : undefined }, 201);
});
