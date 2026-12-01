'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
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

  // Fase 2: ganti dengan contract.revokeCertificate(id, reason).
  const revoke = (c: Certificate) =>
    a.openWallet({
      rows: [['Aksi', 'Cabut sertifikat'], ['Sertifikat', c.id, true], ['Alasan', reason], ['Jaringan', NETWORKS[a.db.settings.network]]],
      run: () => {
        a.update((d) => {
          const x = d.certs.find((y) => y.id === c.id)!;
          const tx = pushTx(d, { type: 'cabut', label: 'Pencabutan', ref: c.id, inst: s.name });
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
      <h1 className="h1">Sertifikat</h1>
      <div className="field" style={{ position: 'relative' }}>
        <label className="sr" htmlFor="q">Cari sertifikat</label>
        <span style={{ position: 'absolute', left: 12, top: 14, color: 'var(--faint)' }}><Icon n="search" s={18} /></span>
        <input id="q" className="input" type="search" placeholder="Nama, NIM, atau ID" style={{ paddingLeft: 38 }} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Tabs label="Status" items={[['semua', 'Semua'], ['valid', 'Terbit'], ['dicabut', 'Dicabut']]} value={f} onChange={setF} />
      {rows.length ? (
        <ul className="list">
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
      ) : (
        <p className="empty">Tidak ada sertifikat yang cocok.</p>
      )}
    </div>
  );
}
