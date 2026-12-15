import type { Certificate, DB, DocType, Draft, Tx } from './types';
import { CONTRACT, ISSUER_WALLET, PROGRAMS, UNR, byAtDesc, hex } from './utils';

// Data off-chain (nama, NIM, berkas, log) dan data contoh disimpan di localStorage browser.
// Data on-chain ditulis dan dibaca lewat lib/chain.ts. Fase 3: pindahkan data off-chain ke backend.

const KEY = 'certchain-demo-v2';
/** SHA-256 dari "demo1234", kata sandi akun lulusan contoh. */
export const DEMO_PW_HASH = '0ead2060b65992dca4769af601a1b3a35ef38cfad2c2c465bb160ea764157c5d';
const DEMO_HOLDERS = ['rina.maharani@email.example', 'nadia.putri@email.example', 'ayu.lestari@email.example', 'fajar.hidayat@email.example'];

export const emptyDraft = (): Draft => ({
  name: '',
  nim: '',
  email: '',
  program: PROGRAMS[0],
  type: 'Ijazah',
  grad: '',
  fileName: '',
  fileSize: 0,
  hash: ''
});

/** Catat transaksi. Tanpa `real`, tx hash dan blok dibuat acak (mode demo). */
export function pushTx(d: DB, t: Omit<Tx, 'hash' | 'block' | 'at'>, real?: { hash: string; block: number }): Tx {
  if (real) d.block = Math.max(d.block, real.block);
  else d.block += 3 + Math.floor(Math.random() * 40);
  const tx: Tx = { hash: real?.hash ?? `0x${hex(32)}`, block: real?.block ?? d.block, at: new Date().toISOString(), ...t };
  d.tx.unshift(tx);
  d.tx = d.tx.slice(0, 300);
  return tx;
}

function cert(
  id: string, name: string, nim: string, email: string, program: string, type: DocType,
  grad: string, issued: string, block: number, extra: Partial<Certificate> = {}
): Certificate {
  return {
    id, name, nim, email, program, type, graduatedAt: grad, issuedAt: issued, institution: UNR,
    issuer: ISSUER_WALLET, status: 'valid', docHash: hex(32), txHash: `0x${hex(32)}`, block, ...extra
  };
}

export function seed(): DB {
  const certs: Certificate[] = [
    cert('CERT-2026-247', 'Ayu Lestari', '2201234530', 'ayu.lestari@email.example', 'S1 Manajemen', 'Ijazah', '2026-08-28', '2026-10-13T15:42:00+07:00', 6850977),
    cert('CERT-2026-245', 'Nadia Putri', '2201234512', 'nadia.putri@email.example', 'S1 Akuntansi', 'Ijazah', '2026-08-28', '2026-10-12T10:05:00+07:00', 6849512),
    cert('CERT-2026-002', 'Rina Maharani', '2201234567', 'rina.maharani@email.example', 'S1 Teknik Informatika', 'Transkrip', '2026-08-28', '2026-09-18T09:14:02+07:00', 6842121),
    cert('CERT-2026-001', 'Rina Maharani', '2201234567', 'rina.maharani@email.example', 'S1 Teknik Informatika', 'Ijazah', '2026-08-28', '2026-09-18T09:12:44+07:00', 6842115),
    cert('CERT-2025-031', 'Fajar Hidayat', '2101234588', 'fajar.hidayat@email.example', 'S1 Teknik Informatika', 'Ijazah', '2025-08-30', '2025-09-20T09:00:00+07:00', 6402244,
      { status: 'dicabut', revokedAt: '2026-10-02T09:02:00+07:00', reason: 'Koreksi data' })
  ];

  const tx: Tx[] = certs.map((x) => ({
    hash: x.txHash, block: x.block, at: x.issuedAt, type: 'terbit' as const, label: 'Penerbitan', ref: x.id, inst: UNR
  }));
  tx.push({ hash: `0x${hex(32)}`, block: 6802244, at: '2026-10-02T09:02:00+07:00', type: 'cabut', label: 'Pencabutan', ref: 'CERT-2025-031', inst: UNR });
  tx.push({ hash: `0x${hex(32)}`, block: 6850961, at: '2026-10-13T15:30:00+07:00', type: 'gagal', label: 'Penerbitan gagal', ref: 'Dimas Saputra', inst: UNR });
  tx.push({ hash: `0x${hex(32)}`, block: 6848120, at: '2026-10-11T11:20:00+07:00', type: 'setuju', label: 'Persetujuan issuer', ref: 'Sekolah Tinggi Ekonomi Garuda', inst: 'Admin' });
  tx.sort(byAtDesc);

  return {
    v: 1,
    session: null,
    seq: 248,
    block: 6851402,
    certs,
    tx,
    vlogs: [
      { id: 'CERT-2026-001', q: 'CERT-2026-001', via: 'QR', at: '2026-10-14T09:40:00+07:00', result: 'valid' },
      { id: 'CERT-2026-001', q: 'CERT-2026-001', via: 'ID', at: '2026-10-13T16:12:00+07:00', result: 'valid' },
      { id: 'CERT-2026-002', q: 'CERT-2026-002', via: 'PDF', at: '2026-10-13T14:05:00+07:00', result: 'valid' },
      { id: 'CERT-2026-001', q: 'CERT-2026-001', via: 'QR', at: '2026-10-08T11:20:00+07:00', result: 'valid' }
    ],
    institutions: [
      { id: 'i1', name: UNR, code: '031024', wallet: ISSUER_WALLET, status: 'aktif', approvedAt: '2026-03-03T10:00:00+07:00' },
      { id: 'i2', name: 'Universitas Mandala Kencana', code: '041087', wallet: '0x5aB3c1D9e7F04b2A6c8E1d3F5a7B9c0E2d4F6a81', status: 'aktif', approvedAt: '2026-04-12T10:00:00+07:00' },
      { id: 'i3', name: 'Sekolah Tinggi Ekonomi Garuda', code: '032156', wallet: '0x3cD8a2E6f1B94c7D0e5A3b8C6d1F9e2A7c4B0d55', status: 'aktif', approvedAt: '2026-10-11T11:20:00+07:00' },
      { id: 'i4', name: 'Politeknik Harapan Bangsa', code: '051203', wallet: '0x9E4b2c7A1d8F3e6B0a5C9d2E4f7A1b3C6d8E7C10', status: 'menunggu', submittedAt: '2026-10-13T08:30:00+07:00' },
      { id: 'i5', name: 'Institut Teknologi Cendana', code: '043318', wallet: '0x2F81d4B7e0A3c6F9b2D5e8A1c4F7b0E3d6A9a3D5', status: 'menunggu', submittedAt: '2026-10-12T13:10:00+07:00' },
      { id: 'i6', name: 'Akademi Seni Lontar', code: '061072', wallet: '0x6Db2e9F4a7C0d3B6e1A8f5C2d9B4e7A0c3F6b1E8', status: 'nonaktif', approvedAt: '2025-11-02T10:00:00+07:00' }
    ],
    users: [
      { name: 'Dewi Anggraini', email: 'dewi.a@unr.example', role: 'Issuer', org: UNR, status: 'aktif' },
      { name: 'Hendra Setiawan', email: 'hendra.s@unr.example', role: 'Issuer', org: UNR, status: 'aktif' },
      { name: 'Rina Maharani', email: 'rina.maharani@email.example', role: 'Holder', org: UNR, status: 'aktif', pwHash: DEMO_PW_HASH },
      { name: 'Nadia Putri', email: 'nadia.putri@email.example', role: 'Holder', org: UNR, status: 'aktif', pwHash: DEMO_PW_HASH },
      { name: 'Ayu Lestari', email: 'ayu.lestari@email.example', role: 'Holder', org: UNR, status: 'aktif', pwHash: DEMO_PW_HASH },
      { name: 'Fajar Hidayat', email: 'fajar.hidayat@email.example', role: 'Holder', org: UNR, status: 'aktif', pwHash: DEMO_PW_HASH },
      { name: 'Arif Kurniawan', email: 'arif.k@phb.example', role: 'Issuer', org: 'Politeknik Harapan Bangsa', status: 'ditangguhkan' },
      { name: 'Yohana Sitompul', email: 'yohana@certchain.example', role: 'Admin', org: 'CertChain', status: 'aktif' }
    ],
    settings: { network: 'sepolia', paused: false, contract: CONTRACT, gasLimit: 300000 }
  };
}

export function load(): DB {
  try {
    const s = window.localStorage.getItem(KEY);
    if (s) {
      const o = JSON.parse(s);
      if (o && o.v === 1) {
        // Data demo lama belum punya kata sandi: lengkapi akun lulusan contoh.
        for (const u of (o as DB).users) {
          if (u.role === 'Holder' && !u.pwHash && DEMO_HOLDERS.includes(u.email)) u.pwHash = DEMO_PW_HASH;
        }
        return o as DB;
      }
    }
  } catch {
    /* abaikan */
  }
  return seed();
}

export function save(db: DB) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* abaikan */
  }
}
