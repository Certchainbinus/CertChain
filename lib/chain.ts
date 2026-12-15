// Koneksi ke smart contract CertChain di Sepolia tanpa library tambahan.
// Baca data lewat RPC publik (tidak perlu wallet), tulis data lewat MetaMask (EIP-1193).

/** Alamat kontrak hasil deploy. Kosong = aplikasi hanya berjalan dalam mode demo. */
export const DEPLOYED_ADDRESS = '0xe3307b8d36a3ac7c3dc9e918f1e2889f6124f7f7';
export const CONTRACT_ADDRESS = (process.env.NEXT_PUBLIC_CERTCHAIN_ADDRESS || DEPLOYED_ADDRESS).trim();
export const RPC_URL = process.env.NEXT_PUBLIC_SEPOLIA_RPC || 'https://ethereum-sepolia-rpc.publicnode.com';
export const SEPOLIA_ID = '0xaa36a7'; // 11155111
export const EXPLORER = 'https://sepolia.etherscan.io';

export const txUrl = (hash: string) => `${EXPLORER}/tx/${hash}`;
export const addressUrl = (addr: string) => `${EXPLORER}/address/${addr}`;

// Selector fungsi dan error = 4 byte pertama keccak256 dari signature-nya.
const SEL = {
  issueCertificate: '62c985c3', // issueCertificate(string,bytes32)
  revokeCertificate: '142e1542', // revokeCertificate(string)
  getCertificate: 'ed0f2e75', // getCertificate(string)
  findByHash: '51c98991', // findByHash(bytes32)
  isIssuer: '877b9a67', // isIssuer(address)
  paused: '5c975abb', // paused()
  owner: '8da5cb5b', // owner()
  addIssuer: '20694db0', // addIssuer(address)
  removeIssuer: '47bc7093', // removeIssuer(address)
  setPaused: '16c38b3c' // setPaused(bool)
};

/** Blok tempat kontrak di-deploy; log transaksi dibaca mulai dari blok ini. */
export const DEPLOY_BLOCK = Number(process.env.NEXT_PUBLIC_CERTCHAIN_FROM_BLOCK || 12344700);

// topic0 = keccak256 dari signature event.
export const TOPIC = {
  issued: '0x1d6247a01242bd78bef770d2d138b88590af39adcaf06ad972de51cac21cad5c', // CertificateIssued(string,bytes32,address,uint64)
  revoked: '0x4625c15b416e82b829e2cbd2609e17b724a396e28d07da07b7dd06612ee42f56', // CertificateRevoked(string,address,uint64)
  issuerAdded: '0x05e7c881d716bee8cb7ed92293133ba156704252439e5c502c277448f04e20c2', // IssuerAdded(address)
  issuerRemoved: '0xaf66545c919a3be306ee446d8f42a9558b5b022620df880517bc9593ec0f2d52', // IssuerRemoved(address)
  pausedSet: '0x40db37ff5c0bdc2c427fbb2078c8f24afea940abac0e3c23bb4ea3bf2da2b212', // PausedSet(bool)
  ownership: '0x8be0079c531659141344cd1fd0a4f28419497f9722a3daafe3b4186f6b6457e0' // OwnershipTransferred(address,address)
};

const ERRORS: Record<string, string> = {
  '30cd7471': 'Wallet ini bukan admin kontrak.',
  '54ec5063': 'Wallet ini belum terdaftar sebagai penerbit di kontrak.',
  fad672d8: 'Penerbitan sedang dijeda oleh admin.',
  '917e4f6a': 'ID sertifikat kosong.',
  '70df377c': 'Hash dokumen kosong.',
  '3e94e18a': 'ID sertifikat ini sudah dipakai di blockchain.',
  '3f734654': 'Dokumen ini sudah pernah dicatat di blockchain.',
  c5723b51: 'Sertifikat tidak ditemukan di blockchain.',
  '905e7107': 'Sertifikat ini sudah dicabut.',
  c7c8beea: 'Hanya wallet yang menerbitkan sertifikat ini yang bisa mencabutnya.',
  d92e233d: 'Alamat wallet tidak boleh kosong.'
};

export type OnchainStatus = 0 | 1 | 2; // 0 = tidak ada, 1 = Valid, 2 = Dicabut

export interface OnchainCert {
  status: OnchainStatus;
  docHash: string; // tanpa 0x
  issuer: string;
  issuedAt: number; // detik
  revokedAt: number;
}

interface Eip1193 {
  request: (a: { method: string; params?: unknown[] | Record<string, unknown> }) => Promise<any>;
}

const eth = (): Eip1193 | undefined => (typeof window === 'undefined' ? undefined : (window as any).ethereum);

export const chainReady = () => /^0x[0-9a-fA-F]{40}$/.test(CONTRACT_ADDRESS);
export const hasWallet = () => !!eth();

// ---------- ABI encode / decode ----------

const pad = (h: string) => h.padStart(64, '0');
const num = (n: number) => pad(n.toString(16));
const strip = (h: string) => (h.startsWith('0x') ? h.slice(2) : h).toLowerCase();

function encString(s: string) {
  const bytes = new TextEncoder().encode(s);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const padded = hex.padEnd(Math.ceil(hex.length / 64) * 64, '0');
  return num(bytes.length) + padded;
}

function decString(data: string, offsetWord: number) {
  const at = offsetWord * 2;
  const len = parseInt(data.slice(at, at + 64), 16);
  const hex = data.slice(at + 64, at + 64 + len * 2);
  const bytes = new Uint8Array((hex.match(/.{2}/g) || []).map((b) => parseInt(b, 16)));
  return new TextDecoder().decode(bytes);
}

const word = (data: string, i: number) => data.slice(i * 64, i * 64 + 64);

export const encode = {
  issue: (id: string, docHash: string) => `0x${SEL.issueCertificate}${num(64)}${pad(strip(docHash))}${encString(id)}`,
  revoke: (id: string) => `0x${SEL.revokeCertificate}${num(32)}${encString(id)}`,
  getCertificate: (id: string) => `0x${SEL.getCertificate}${num(32)}${encString(id)}`,
  findByHash: (docHash: string) => `0x${SEL.findByHash}${pad(strip(docHash))}`,
  isIssuer: (addr: string) => `0x${SEL.isIssuer}${pad(strip(addr))}`,
  paused: () => `0x${SEL.paused}`,
  owner: () => `0x${SEL.owner}`,
  addIssuer: (addr: string) => `0x${SEL.addIssuer}${pad(strip(addr))}`,
  removeIssuer: (addr: string) => `0x${SEL.removeIssuer}${pad(strip(addr))}`,
  setPaused: (v: boolean) => `0x${SEL.setPaused}${num(v ? 1 : 0)}`
};

export const decode = {
  certificate: (ret: string): OnchainCert => {
    const d = strip(ret);
    return {
      status: parseInt(word(d, 0), 16) as OnchainStatus,
      docHash: word(d, 1),
      issuer: `0x${word(d, 2).slice(24)}`,
      issuedAt: parseInt(word(d, 3), 16),
      revokedAt: parseInt(word(d, 4), 16)
    };
  },
  findByHash: (ret: string) => {
    const d = strip(ret);
    const offset = parseInt(word(d, 0), 16);
    return { id: decString(d, offset), status: parseInt(word(d, 1), 16) as OnchainStatus };
  },
  bool: (ret: string) => parseInt(strip(ret) || '0', 16) === 1,
  address: (ret: string) => `0x${strip(ret).slice(-40)}`,
  /** string pertama di data event (offset di word 0). */
  eventString: (data: string) => {
    const d = strip(data);
    return decString(d, parseInt(word(d, 0), 16));
  },
  word: (data: string, i: number) => word(strip(data), i)
};

// ---------- Pesan error ----------

/** Ubah error dari RPC atau MetaMask menjadi pesan yang bisa dipahami pengguna. */
export function friendly(e: unknown): string {
  const err = e as { code?: number; message?: string };
  if (err?.code === 4001) return 'Transaksi ditolak di MetaMask. Tidak ada perubahan.';
  let raw = '';
  try {
    raw = JSON.stringify(e);
  } catch {
    raw = String(e);
  }
  raw += ` ${err?.message ?? ''}`;
  for (const m of raw.matchAll(/0x([0-9a-fA-F]{8})/g)) {
    const msg = ERRORS[m[1].toLowerCase()];
    if (msg) return `${msg} Tidak ada perubahan tersimpan.`;
  }
  if (/insufficient funds/i.test(raw)) return 'Saldo Sepolia ETH di wallet tidak cukup untuk biaya gas. Isi dulu dari faucet.';
  if (/user rejected|user denied/i.test(raw)) return 'Transaksi ditolak di MetaMask. Tidak ada perubahan.';
  return err?.message || 'Transaksi gagal. Coba lagi.';
}

// ---------- RPC ----------

async function rpc(method: string, params: unknown[]) {
  let res: Response;
  try {
    res = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params })
    });
  } catch (netErr) {
    // RPC publik tidak bisa dijangkau: pakai koneksi MetaMask kalau sedang di Sepolia.
    const w = eth();
    if (w && (await w.request({ method: 'eth_chainId' })) === SEPOLIA_ID) return w.request({ method, params });
    throw new Error('Tidak bisa terhubung ke jaringan Sepolia. Periksa koneksi internet.');
  }
  const j = await res.json();
  if (j.error) throw j.error;
  return j.result;
}

const call = (data: string, from?: string) => rpc('eth_call', [{ to: CONTRACT_ADDRESS, data, ...(from ? { from } : {}) }, 'latest']);

export async function getCertificate(id: string): Promise<OnchainCert> {
  return decode.certificate(await call(encode.getCertificate(id)));
}

export async function findByHash(docHash: string) {
  return decode.findByHash(await call(encode.findByHash(docHash)));
}

export async function isIssuer(addr: string) {
  return decode.bool(await call(encode.isIssuer(addr)));
}

export async function isPaused() {
  return decode.bool(await call(encode.paused()));
}

export async function getOwner() {
  return decode.address(await call(encode.owner()));
}

export type ChainEventType = 'terbit' | 'cabut' | 'setuju' | 'nonaktifkan' | 'jeda' | 'owner';

export interface ChainEvent {
  type: ChainEventType;
  label: string;
  ref: string;
  actor: string;
  hash: string;
  block: number;
  at: string;
}

/** Semua event kontrak sejak deploy, terbaru di atas. Waktu diambil dari blok masing-masing. */
export async function getEvents(): Promise<ChainEvent[]> {
  const logs: any[] = await rpc('eth_getLogs', [{ address: CONTRACT_ADDRESS, fromBlock: `0x${DEPLOY_BLOCK.toString(16)}`, toBlock: 'latest' }]);
  const times = new Map<string, string>();
  for (const bn of Array.from(new Set(logs.map((l) => l.blockNumber as string)))) {
    const b = await rpc('eth_getBlockByNumber', [bn, false]);
    times.set(bn, new Date(parseInt(b.timestamp, 16) * 1000).toISOString());
  }
  const addr = (t: string) => `0x${strip(t).slice(-40)}`;
  const out: ChainEvent[] = [];
  for (const l of logs) {
    const base = { hash: l.transactionHash as string, block: parseInt(l.blockNumber, 16), at: times.get(l.blockNumber) || '' };
    const t0 = (l.topics[0] || '').toLowerCase();
    if (t0 === TOPIC.issued) out.push({ ...base, type: 'terbit', label: 'Penerbitan', ref: decode.eventString(l.data), actor: addr(l.topics[2]) });
    else if (t0 === TOPIC.revoked) out.push({ ...base, type: 'cabut', label: 'Pencabutan', ref: decode.eventString(l.data), actor: addr(l.topics[1]) });
    else if (t0 === TOPIC.issuerAdded) out.push({ ...base, type: 'setuju', label: 'Penerbit ditambahkan', ref: addr(l.topics[1]), actor: '' });
    else if (t0 === TOPIC.issuerRemoved) out.push({ ...base, type: 'nonaktifkan', label: 'Penerbit dinonaktifkan', ref: addr(l.topics[1]), actor: '' });
    else if (t0 === TOPIC.pausedSet) out.push({ ...base, type: 'jeda', label: decode.bool(l.data) ? 'Penerbitan dijeda' : 'Penerbitan dilanjutkan', ref: 'Kontrak', actor: '' });
    else if (t0 === TOPIC.ownership) out.push({ ...base, type: 'owner', label: 'Pemilik kontrak ditetapkan', ref: addr(l.topics[2]), actor: '' });
  }
  return out.sort((a, b) => b.block - a.block);
}

// ---------- Wallet ----------

async function ensureSepolia(w: Eip1193) {
  if ((await w.request({ method: 'eth_chainId' })) === SEPOLIA_ID) return;
  try {
    await w.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: SEPOLIA_ID }] });
  } catch (e) {
    if ((e as { code?: number }).code !== 4902) throw e;
    await w.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: SEPOLIA_ID,
          chainName: 'Sepolia',
          nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
          rpcUrls: [RPC_URL],
          blockExplorerUrls: [EXPLORER]
        }
      ]
    });
  }
}

/** Minta izin MetaMask, pastikan di jaringan Sepolia, lalu kembalikan alamat wallet. */
export async function connectWallet(): Promise<string> {
  const w = eth();
  if (!w) throw new Error('MetaMask belum terpasang di browser ini.');
  const accounts: string[] = await w.request({ method: 'eth_requestAccounts' });
  if (!accounts?.length) throw new Error('Tidak ada akun yang dipilih di MetaMask.');
  await ensureSepolia(w);
  return accounts[0];
}

/**
 * Kirim transaksi ke kontrak lewat MetaMask lalu tunggu sampai masuk blok.
 * Transaksi disimulasikan dulu dengan eth_call supaya error kontrak terlihat sebelum membayar gas.
 */
export async function sendTx(from: string, data: string): Promise<{ hash: string; block: number }> {
  const w = eth();
  if (!w) throw new Error('MetaMask belum terpasang di browser ini.');
  await ensureSepolia(w);
  await call(data, from);
  const hash: string = await w.request({ method: 'eth_sendTransaction', params: [{ from, to: CONTRACT_ADDRESS, data }] });
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const r = await rpc('eth_getTransactionReceipt', [hash]).catch(() => null);
    if (r) {
      if (r.status !== '0x1') throw new Error('Transaksi gagal di jaringan. Tidak ada perubahan tersimpan.');
      return { hash, block: parseInt(r.blockNumber, 16) };
    }
  }
  throw new Error(`Transaksi belum masuk blok setelah 3 menit. Cek statusnya di ${txUrl(hash)}`);
}

export const issueOnchain = (from: string, id: string, docHash: string) => sendTx(from, encode.issue(id, docHash));
export const revokeOnchain = (from: string, id: string) => sendTx(from, encode.revoke(id));
export const addIssuerOnchain = (from: string, issuer: string) => sendTx(from, encode.addIssuer(issuer));
export const removeIssuerOnchain = (from: string, issuer: string) => sendTx(from, encode.removeIssuer(issuer));
export const setPausedOnchain = (from: string, value: boolean) => sendTx(from, encode.setPaused(value));
