// Database Postgres (Neon di Vercel) untuk data off-chain: profil lulusan, metadata sertifikat, akun, dan log.
import { neon } from '@neondatabase/serverless';

export type Row = Record<string, any>;

const url = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
export const dbReady = () => !!url();

let client: ReturnType<typeof neon> | null = null;
let schema: Promise<void> | null = null;

export function sql() {
  if (!client) client = neon(url());
  return client;
}

const rows = async (p: Promise<unknown>) => (await p) as Row[];

/** Tabel dibuat otomatis saat API pertama kali dipanggil. */
export function ensureSchema() {
  if (!schema) {
    schema = (async () => {
      const q = sql();
      await q`create table if not exists certificates (
        id text primary key,
        doc_hash text unique not null,
        issuer text not null,
        institution text not null,
        name text not null,
        nim text not null,
        email text not null,
        program text not null,
        type text not null,
        graduated_at date not null,
        issued_at timestamptz not null,
        tx_hash text not null,
        block integer not null,
        file_url text,
        status text not null default 'valid',
        revoked_at timestamptz,
        revoke_tx text,
        reason text,
        created_at timestamptz not null default now()
      )`;
      await q`create index if not exists certificates_email on certificates (email)`;
      await q`create table if not exists holders (
        email text primary key,
        name text not null,
        pw_hash text not null,
        fails integer not null default 0,
        locked_until timestamptz,
        created_at timestamptz not null default now()
      )`;
      await q`create table if not exists verifications (
        id bigserial primary key,
        cert_id text,
        query text not null,
        via text not null,
        result text not null,
        at timestamptz not null default now()
      )`;
      await q`create index if not exists verifications_cert on verifications (cert_id)`;
      await q`create table if not exists id_counters (year integer primary key, n integer not null)`;
      await q`create table if not exists rate_limits (key text not null, win bigint not null, n integer not null, primary key (key, win))`;
    })().catch((e) => {
      schema = null;
      throw e;
    });
  }
  return schema;
}

// ---------- sertifikat ----------

export const getCert = async (id: string) => (await rows(sql()`select * from certificates where id = ${id}`))[0] as Row | undefined;
export const getCertByHash = async (h: string) => (await rows(sql()`select * from certificates where doc_hash = ${h}`))[0] as Row | undefined;
export const certsByEmail = (email: string) => rows(sql()`select * from certificates where email = ${email} order by id`);

export async function insertCert(c: {
  id: string; docHash: string; issuer: string; institution: string; name: string; nim: string; email: string;
  program: string; type: string; graduatedAt: string; issuedAt: string; txHash: string; block: number; fileUrl: string | null;
}) {
  await sql()`insert into certificates
    (id, doc_hash, issuer, institution, name, nim, email, program, type, graduated_at, issued_at, tx_hash, block, file_url)
    values (${c.id}, ${c.docHash}, ${c.issuer}, ${c.institution}, ${c.name}, ${c.nim}, ${c.email}, ${c.program}, ${c.type},
            ${c.graduatedAt}, ${c.issuedAt}, ${c.txHash}, ${c.block}, ${c.fileUrl})`;
}

export async function markRevoked(id: string, revokedAt: string, tx: string, reason: string) {
  await sql()`update certificates set status = 'dicabut', revoked_at = ${revokedAt}, revoke_tx = ${tx},
    reason = coalesce(reason, ${reason}) where id = ${id}`;
}

/** Nomor urut ID sertifikat per tahun. min = nomor terkecil yang boleh dipakai. */
export async function nextSeq(year: number, min: number) {
  const r = await rows(sql()`insert into id_counters (year, n) values (${year}, ${Math.max(1, min)})
    on conflict (year) do update set n = greatest(id_counters.n + 1, ${min}) returning n`);
  return Number(r[0].n);
}

// ---------- akun lulusan ----------

export const getHolder = async (email: string) => (await rows(sql()`select * from holders where email = ${email}`))[0] as Row | undefined;

export async function insertHolder(email: string, name: string, pwHash: string) {
  await sql()`insert into holders (email, name, pw_hash) values (${email}, ${name}, ${pwHash}) on conflict (email) do nothing`;
}

export async function loginFailed(email: string, lockSeconds: number, maxFails: number) {
  await sql()`update holders set
    fails = case when fails + 1 >= ${maxFails} then 0 else fails + 1 end,
    locked_until = case when fails + 1 >= ${maxFails} then now() + make_interval(secs => ${lockSeconds}) else locked_until end
    where email = ${email}`;
}

export async function loginOk(email: string) {
  await sql()`update holders set fails = 0, locked_until = null where email = ${email}`;
}

// ---------- log verifikasi dan batas permintaan ----------

export async function insertVerification(certId: string | null, query: string, via: string, result: string) {
  await sql()`insert into verifications (cert_id, query, via, result) values (${certId}, ${query}, ${via}, ${result})`;
}

export const verificationsFor = (ids: string[]) =>
  rows(sql()`select cert_id, query, via, result, at from verifications where cert_id = any(${ids}) order by at desc limit 200`);

/** Tambah hitungan untuk key di jendela 1 menit sekarang, lalu kembalikan jumlahnya. */
export async function rateHit(key: string) {
  const win = Math.floor(Date.now() / 60000);
  const r = await rows(sql()`insert into rate_limits (key, win, n) values (${key}, ${win}, 1)
    on conflict (key, win) do update set n = rate_limits.n + 1 returning n`);
  if (Math.random() < 0.05) await sql()`delete from rate_limits where win < ${win - 5}`;
  return Number(r[0].n);
}
