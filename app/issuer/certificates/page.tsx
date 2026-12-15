'use client';

import { Fragment, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { friendly, revokeOnchain } from '@/lib/chain';
import { api, backend } from '@/lib/api';
import { Icon, Tabs, Tag } from '@/components/ui';
import { pushTx } from '@/lib/store';
import type { Certificate } from '@/lib/types';
import { NETWORKS, byIssuedDesc, fmtD } from '@/lib/utils';

export default function CertificatesPage() {
  const a = useApp();
  const router = useRouter();
  const s = a.db.session!;
  const [q, setQ] = useState('');
  const [f, setF] = useState('semua');
  const [open, setOpen] = useState<string | null>(null);
  const [reason, setReason] = useState('Koreksi data');
  const t = q.trim().toLowerCase();

  const rows = a.db.certs
    .filter((c) => c.issuer === s.wallet)
    .filter((c) => f === 'semua' || c.status === f)
    .filter((c) => !t || c.name.toLowerCase().includes(t) || c.nim.includes(t) || c.id.toLowerCase().includes(t))
    .sort(byIssuedDesc);

  // Sertifikat yang tercatat di Sepolia dicabut lewat kontrak; alasan pencabutan tetap disimpan di luar blockchain.
  const revoke = (c: Certificate) =>
    a.openWallet({
      real: !!c.onchain,
      rows: [['Aksi', 'Cabut sertifikat'], ['Sertifikat', c.id, true], ['Alasan', reason], ['Jaringan', c.onchain ? 'Sepolia' : NETWORKS[a.db.settings.network]]],
      run: async () => {
        let real: { hash: string; block: number } | undefined;
        if (c.onchain) {
          if (!s.chain) throw new Error('Sertifikat ini tercatat di Sepolia. Masuk dengan MetaMask (Sepolia) untuk mencabutnya.');
          try {
            real = await revokeOnchain(s.wallet as string, c.id);
          } catch (e) {
            throw new Error(friendly(e));
          }
          // Alasan pencabutan disimpan di server (tidak di blockchain). Kegagalan di sini tidak membatalkan pencabutan.
          const tx = real.hash;
          void backend()
            .then((be) => (be.db ? api(`/api/certificates/${encodeURIComponent(c.id)}/revoke`, { body: { txHash: tx, reason } }) : null))
            .catch(() => a.toast('Sertifikat dicabut di blockchain, tetapi alasannya gagal disimpan ke server.'));
        }
        a.update((d) => {
          const x = d.certs.find((y) => y.id === c.id)!;
          const tx = pushTx(d, { type: 'cabut', label: 'Pencabutan', ref: c.id, inst: s.name }, real);
          x.status = 'dicabut';
          x.revokedAt = tx.at;
          x.reason = reason;
          return d;
        });
        setOpen(null);
        a.toast('Sertifikat dicabut.');
      },
      onReject: () => a.toast('Transaksi dibatalkan. Tidak ada perubahan.')
    });

  return (
    <div className="screen">
      <h1 className="h1">Daftar sertifikat</h1>
      <div className="toolbar">
      <div className="field search" style={{ position: 'relative' }}>
        <label className="sr" htmlFor="q">Cari sertifikat</label>
        <span style={{ position: 'absolute', left: 12, top: 14, color: 'var(--faint)' }}><Icon n="search" s={18} /></span>
        <input id="q" className="input" type="search" placeholder="Nama, NIM, atau ID" style={{ paddingLeft: 38 }} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Tabs label="Status" items={[['semua', 'Semua'], ['valid', 'Terbit'], ['dicabut', 'Dicabut']]} value={f} onChange={setF} />
      </div>
      {rows.length ? (
        <>
        <table className="tbl d-only">
          <thead>
            <tr><th>ID</th><th>Nama</th><th className="opt">NIM</th><th className="opt">Program studi</th><th>Dokumen</th><th>Terbit</th><th>Status</th><th aria-label="Aksi" /></tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <Fragment key={c.id}>
                <tr>
                  <td className="mono">{c.id}</td>
                  <td>{c.name}</td>
                  <td className="mono opt">{c.nim}</td>
                  <td className="opt">{c.program}</td>
                  <td>{c.type}</td>
                  <td>{fmtD(c.issuedAt)}</td>
                  <td><Tag s={c.status} /></td>
                  <td className="tbl-act">
                    <button type="button" className="link" onClick={() => router.push(`/v/${c.id}/history`)}>Detail</button>
                    {c.status === 'valid' ? (
                      <button type="button" className="link accent" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>Cabut</button>
                    ) : null}
                  </td>
                </tr>
                {open === c.id && c.status === 'valid' ? (
                  <tr className="tbl-sub">
                    <td colSpan={8}>
                      <div className="expand inline">
                        <label className="label" htmlFor={`r-${c.id}`}>Alasan pencabutan</label>
                        <select id={`r-${c.id}`} className="select" value={reason} onChange={(e) => setReason(e.target.value)}>
                          <option>Koreksi data</option>
                          <option>Dokumen salah</option>
                          <option>Pelanggaran akademik</option>
                        </select>
                        <button type="button" className="btn sec sm" onClick={() => setOpen(null)}>Batal</button>
                        <button type="button" className="btn sm danger" onClick={() => revoke(c)}>Cabut dengan wallet</button>
                      </div>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
        </table>
        <ul className="list m-only">
          {rows.map((c) => (
            <li key={c.id}>
              <button type="button" className="row" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>
                <span className="main">
                  <span className="t1">{c.name}</span>
                  <span className="t2"><span className="mono">{c.id}</span>, {fmtD(c.issuedAt)}</span>
                </span>
                <Tag s={c.status} />
              </button>
              {open === c.id ? (
                <div className="expand">
                  {c.status === 'valid' ? (
                    <select className="select" aria-label="Alasan pencabutan" value={reason} onChange={(e) => setReason(e.target.value)}>
                      <option>Koreksi data</option>
                      <option>Dokumen salah</option>
                      <option>Pelanggaran akademik</option>
                    </select>
                  ) : null}
                  <button type="button" className="btn sec sm" onClick={() => router.push(`/v/${c.id}/history`)}>Detail</button>
                  {c.status === 'valid' ? <button type="button" className="btn sm danger" onClick={() => revoke(c)}>Cabut</button> : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        </>
      ) : (
        <p className="empty">Tidak ada sertifikat yang cocok.</p>
      )}
    </div>
  );
}
