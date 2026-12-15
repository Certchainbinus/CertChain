export type CertStatus = 'valid' | 'dicabut';
export type DocType = 'Ijazah' | 'Transkrip';
export type Role = 'issuer' | 'holder' | 'admin';

export interface Certificate {
  id: string;
  name: string;
  nim: string;
  email: string;
  program: string;
  type: DocType;
  graduatedAt: string;
  issuedAt: string;
  institution: string;
  issuer: string;
  status: CertStatus;
  docHash: string;
  txHash: string;
  block: number;
  revokedAt?: string;
  reason?: string;
  /** true jika dicatat di kontrak Sepolia asli, false/undefined untuk data demo. */
  onchain?: boolean;
  /** true jika file PDF aslinya tersimpan di server dan bisa diunduh lulusan. */
  hasFile?: boolean;
}

export type TxType = 'terbit' | 'cabut' | 'gagal' | 'setuju' | 'nonaktifkan' | 'jeda';

export interface Tx {
  hash: string;
  block: number;
  at: string;
  type: TxType;
  label: string;
  ref: string;
  inst: string;
}

export interface VerificationLog {
  id: string | null;
  q: string;
  via: string;
  at: string;
  result: CertStatus | 'tidak';
}

export interface Institution {
  id: string;
  name: string;
  code: string;
  wallet: string;
  status: 'aktif' | 'menunggu' | 'nonaktif' | 'ditolak';
  approvedAt?: string;
  submittedAt?: string;
  email?: string;
}

export interface User {
  name: string;
  email: string;
  role: 'Issuer' | 'Holder' | 'Admin';
  org: string;
  status: 'aktif' | 'ditangguhkan';
  /** SHA-256 kata sandi (hanya untuk demo; di fase 2 autentikasi pindah ke backend). */
  pwHash?: string;
}

export interface Settings {
  network: 'sepolia' | 'amoy';
  paused: boolean;
  contract: string;
  gasLimit: number;
}

export interface Session {
  role: Role;
  name: string;
  wallet?: string;
  email?: string;
  /** true jika kampus masuk dengan MetaMask asli dan transaksi dikirim ke Sepolia. */
  chain?: boolean;
  /** true jika lulusan masuk lewat akun di backend (bukan akun demo di browser). */
  api?: boolean;
}

export interface DB {
  v: 1;
  session: Session | null;
  seq: number;
  block: number;
  certs: Certificate[];
  tx: Tx[];
  vlogs: VerificationLog[];
  institutions: Institution[];
  users: User[];
  settings: Settings;
}

export interface Draft {
  name: string;
  nim: string;
  email: string;
  program: string;
  type: DocType;
  grad: string;
  fileName: string;
  fileSize: number;
  hash: string;
  fileUrl?: string; // object URL untuk pratinjau PDF, hanya di memori
  carried?: boolean; // data angkatan diambil dari penerbitan sebelumnya
  converted?: boolean; // berkas asalnya foto/scan yang diubah menjadi PDF
}
