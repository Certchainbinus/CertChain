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
  paused: '5c975abb' // paused()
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
  paused: () => `0x${SEL.paused}`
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
  bool: (ret: string) => parseInt(strip(ret) || '0', 16) === 1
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
