import type { Session } from './types';

export const ISSUER_WALLET = '0x71C7656EC7ab88b098defB751B7401B5f6d89A3F';
export const ADMIN_WALLET = '0xA11D3b9c5E0f7d2a8B4c6E1F9a0D3c5B7e2F0e42';
export const CONTRACT = '0xC3e70d9A55b1F2e8c4A6d3B90f7E21aC5d8E41B0';
export const UNR = 'Universitas Nusantara Raya';
export const PROGRAMS = ['S1 Teknik Informatika', 'S1 Sistem Informasi', 'S1 Manajemen', 'S1 Akuntansi', 'S1 Ilmu Komunikasi'];
export const NETWORKS: Record<string, string> = { sepolia: 'Sepolia Testnet', amoy: 'Polygon Amoy Testnet' };

export const ID_RE = /^CERT-\d{4}-\d{3}$/;
export const WALLET_RE = /^0x[0-9a-fA-F]{40}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const hex = (n: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');

export const short = (h?: string) => (h ? `${h.slice(0, 6)}…${h.slice(-4)}` : '—');

export const fmtD = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtT = (iso: string) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
export const fmtDT = (iso: string) => `${fmtD(iso)}, ${fmtT(iso)}`;

export const byAtDesc = (a: { at: string }, b: { at: string }) => +new Date(b.at) - +new Date(a.at);
export const byIssuedDesc = (a: { issuedAt: string }, b: { issuedAt: string }) =>
  +new Date(b.issuedAt) - +new Date(a.issuedAt);

export function clone<T>(o: T): T {
  return typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o));
}

export const homeFor = (s: Session | null) =>
  !s ? '/' : s.role === 'issuer' ? '/issuer' : s.role === 'holder' ? '/holder' : '/admin';

export async function sha256Text(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256(file: File) {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* coba cara lama */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function dayLabel(iso: string) {
  const d = new Date(iso);
  const n = new Date();
  if (d.toDateString() === n.toDateString()) return 'Hari ini';
  const y = new Date(n);
  y.setDate(n.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'Kemarin';
  return fmtD(iso);
}

export function groupByDay<T extends { at: string }>(items: T[]) {
  const out: { day: string; items: T[] }[] = [];
  items.forEach((it) => {
    const k = dayLabel(it.at);
    let g = out[out.length - 1];
    if (!g || g.day !== k) {
      g = { day: k, items: [] };
      out.push(g);
    }
    g.items.push(it);
  });
  return out;
}
