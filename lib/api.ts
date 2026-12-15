// Pemanggil backend (Next.js API di Vercel). Jika backend belum disiapkan,
// aplikasi tetap berjalan dengan data di browser seperti sebelumnya.

export interface Backend {
  db: boolean;
  blob: boolean;
  mail: boolean;
}

const NONE: Backend = { db: false, blob: false, mail: false };
let cached: Promise<Backend> | null = null;

/** Status backend, dicek sekali per muat halaman. */
export function backend(): Promise<Backend> {
  if (!cached) {
    cached = fetch('/api/health', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j && typeof j.db === 'boolean' ? { db: j.db, blob: !!j.blob, mail: !!j.mail } : NONE))
      .catch(() => NONE);
  }
  return cached;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(path, {
    method: opts.method || (opts.body !== undefined ? 'POST' : 'GET'),
    headers: opts.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    credentials: 'same-origin',
    cache: 'no-store'
  });
  let j: any = null;
  try {
    j = await r.json();
  } catch {
    /* bukan JSON */
  }
  if (!r.ok) throw new ApiError(r.status, j?.error || `Server tidak merespons (${r.status}).`);
  return j as T;
}

/** Unggah PDF langsung dari browser ke Vercel Blob. Server memberi izin setelah mengecek transaksi penerbitannya. */
export async function uploadPdf(id: string, txHash: string, file: Blob): Promise<string> {
  const { upload } = await import('@vercel/blob/client');
  const r = await upload(`ijazah/${id}.pdf`, file, {
    access: 'public',
    handleUploadUrl: '/api/blob',
    clientPayload: JSON.stringify({ id, txHash }),
    contentType: 'application/pdf'
  });
  return r.url;
}

export interface ServerCert {
  id: string; name: string; nim: string; email: string; program: string; type: 'Ijazah' | 'Transkrip'; institution: string; issuer: string;
  graduatedAt: string; issuedAt: string; status: 'valid' | 'dicabut'; revokedAt: string | null; reason: string | null;
  docHash: string; txHash: string; block: number; hasFile: boolean;
}

export interface PublicCert {
  id: string; name: string; program: string; type: string; institution: string; graduatedAt: string; issuedAt: string;
  status: string; revokedAt: string | null; reason: string | null; txHash: string; block: number;
}
