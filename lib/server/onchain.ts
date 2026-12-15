// Verifikasi transaksi di sisi server: data off-chain hanya disimpan jika transaksinya benar ada di kontrak.
import { CONTRACT_ADDRESS, RPC_URL, TOPIC, decode } from '@/lib/chain';
import { HttpError } from './http';

async function rpc(method: string, params: unknown[]) {
  const r = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    cache: 'no-store'
  });
  const j = await r.json();
  if (j.error) throw new HttpError(502, 'Jaringan Sepolia tidak bisa dihubungi.');
  return j.result;
}

const lower = (s: string) => (s || '').toLowerCase();

async function receipt(txHash: string) {
  if (!/^0x[0-9a-fA-F]{64}$/.test(txHash || '')) throw new HttpError(400, 'Tx hash tidak valid.');
  const r = await rpc('eth_getTransactionReceipt', [txHash]);
  if (!r) throw new HttpError(409, 'Transaksi belum masuk blok. Coba lagi sebentar lagi.');
  if (r.status !== '0x1') throw new HttpError(400, 'Transaksi ini gagal di jaringan.');
  if (lower(r.to) !== lower(CONTRACT_ADDRESS)) throw new HttpError(400, 'Transaksi ini bukan ke kontrak CertChain.');
  return r;
}

function findLog(r: any, topic: string, id: string) {
  return (r.logs as any[]).find(
    (l) => lower(l.address) === lower(CONTRACT_ADDRESS) && lower(l.topics?.[0]) === topic && decode.eventString(l.data) === id
  );
}

/** Pastikan txHash adalah penerbitan sertifikat id, lalu kembalikan hash dokumen dan penerbitnya. */
export async function verifyIssued(txHash: string, id: string) {
  const r = await receipt(txHash);
  const l = findLog(r, TOPIC.issued, id);
  if (!l) throw new HttpError(400, `Transaksi ini tidak menerbitkan sertifikat ${id}.`);
  return {
    docHash: lower(l.topics[1]).slice(2),
    issuer: `0x${lower(l.topics[2]).slice(-40)}`,
    issuedAt: new Date(parseInt(decode.word(l.data, 1), 16) * 1000).toISOString(),
    block: parseInt(r.blockNumber, 16)
  };
}

/** Pastikan txHash adalah pencabutan sertifikat id. */
export async function verifyRevoked(txHash: string, id: string) {
  const r = await receipt(txHash);
  const l = findLog(r, TOPIC.revoked, id);
  if (!l) throw new HttpError(400, `Transaksi ini tidak mencabut sertifikat ${id}.`);
  return { issuer: `0x${lower(l.topics[1]).slice(-40)}`, revokedAt: new Date(parseInt(decode.word(l.data, 1), 16) * 1000).toISOString() };
}
