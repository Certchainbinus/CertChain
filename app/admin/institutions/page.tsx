'use client';

import { useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Tabs } from '@/components/ui';
import { pushTx } from '@/lib/store';
import { addIssuerOnchain, friendly, removeIssuerOnchain } from '@/lib/chain';
import type { Institution, TxType } from '@/lib/types';
import { NETWORKS, fmtD, short } from '@/lib/utils';

export default function InstitutionsPage() {
  const a = useApp();
  const [tab, setTab] = useState<'menunggu' | 'aktif' | 'nonaktif'>('menunggu');
  const ins = a.db.institutions;
  const list = ins.filter((i) => i.status === tab);
  const n = (s: string) => ins.filter((i) => i.status === s).length;

  // Admin dengan wallet asli: setujui = addIssuer, nonaktifkan = removeIssuer di kontrak Sepolia.
  const chain = !!a.db.session?.chain;
  const act = (i: Institution, to: 'aktif' | 'nonaktif', label: string, type: TxType) =>
    a.openWallet({
      real: chain,
      rows: [
        ['Aksi', label],
        ['Institusi', i.name],
        ['Wallet', short(i.wallet), true],
        ['Fungsi kontrak', to === 'aktif' ? 'addIssuer' : 'removeIssuer', true],
        ['Jaringan', chain ? 'Sepolia' : NETWORKS[a.db.settings.network]]
      ],
      run: async () => {
        let real: { hash: string; block: number } | undefined;
        if (chain) {
          try {
            const from = a.db.session?.wallet as string;
            real = to === 'aktif' ? await addIssuerOnchain(from, i.wallet) : await removeIssuerOnchain(from, i.wallet);
          } catch (e) {
            throw new Error(friendly(e));
          }
        }
        a.update((d) => {
          const x = d.institutions.find((y) => y.id === i.id)!;
          x.status = to;
          if (to === 'aktif') x.approvedAt = new Date().toISOString();
          pushTx(d, { type, label, ref: i.name, inst: 'Admin' }, real);
          return d;
        });
        a.toast(to === 'aktif' ? `${i.name} disetujui sebagai penerbit.` : `${i.name} dinonaktifkan.`);
      },
      onReject: () => a.toast('Transaksi dibatalkan. Tidak ada perubahan.')
    });

  const reject = (i: Institution) => {
    a.update((d) => {
      d.institutions.find((y) => y.id === i.id)!.status = 'ditolak';
      return d;
    });
    a.toast(`Pengajuan ${i.name} ditolak.`);
  };

  return (
    <div className="screen">
      <h1 className="h1">Institusi</h1>
      <Tabs
        label="Status institusi"
        items={[['menunggu', `Menunggu ${n('menunggu')}`], ['aktif', `Aktif ${n('aktif')}`], ['nonaktif', `Nonaktif ${n('nonaktif')}`]]}
        value={tab}
        onChange={(k) => setTab(k as typeof tab)}
      />
      {list.length ? (
        <>
        <table className="tbl d-only">
          <thead>
            <tr><th>Institusi</th><th>Kode PT</th><th>Wallet</th><th>{tab === 'menunggu' ? 'Diajukan' : 'Disetujui'}</th><th aria-label="Aksi" /></tr>
          </thead>
          <tbody>
            {list.map((i) => (
              <tr key={i.id}>
                <td style={{ fontWeight: 600 }}>{i.name}</td>
                <td className="mono">{i.code}</td>
                <td className="mono">{short(i.wallet)}</td>
                <td>{tab === 'menunggu' ? (i.submittedAt ? fmtD(i.submittedAt) : '—') : i.approvedAt ? fmtD(i.approvedAt) : '—'}</td>
                <td className="tbl-act">
                  {tab === 'menunggu' ? (
                    <>
                      <button type="button" className="btn sec sm" onClick={() => reject(i)}>Tolak</button>
                      <button type="button" className="btn sm" onClick={() => act(i, 'aktif', 'Setujui issuer', 'setuju')}>Setujui</button>
                    </>
                  ) : null}
                  {tab === 'aktif' ? <button type="button" className="btn sm danger" onClick={() => act(i, 'nonaktif', 'Nonaktifkan issuer', 'nonaktifkan')}>Nonaktifkan</button> : null}
                  {tab === 'nonaktif' ? <button type="button" className="btn sec sm" onClick={() => act(i, 'aktif', 'Aktifkan kembali issuer', 'setuju')}>Aktifkan</button> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="list m-only">
          {list.map((i) => (
            <li key={i.id} style={{ padding: '14px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span className="t1" style={{ fontWeight: 600 }}>{i.name}</span>
                <span className="t2">{tab === 'menunggu' ? (i.submittedAt ? fmtD(i.submittedAt) : '') : i.approvedAt ? fmtD(i.approvedAt) : ''}</span>
              </div>
              <span className="t2 mono">{short(i.wallet)}</span>
              <div className="actions" style={{ marginTop: 10 }}>
                {tab === 'menunggu' ? (
                  <>
                    <button type="button" className="btn sec sm" style={{ flex: 1 }} onClick={() => reject(i)}>Tolak</button>
                    <button type="button" className="btn sm" style={{ flex: 1 }} onClick={() => act(i, 'aktif', 'Setujui issuer', 'setuju')}>Setujui</button>
                  </>
                ) : null}
                {tab === 'aktif' ? (
                  <button type="button" className="btn sm danger" onClick={() => act(i, 'nonaktif', 'Nonaktifkan issuer', 'nonaktifkan')}>Nonaktifkan</button>
                ) : null}
                {tab === 'nonaktif' ? (
                  <button type="button" className="btn sec sm" onClick={() => act(i, 'aktif', 'Aktifkan kembali issuer', 'setuju')}>Aktifkan</button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        </>
      ) : (
        <p className="empty">Tidak ada institusi di daftar ini.</p>
      )}
    </div>
  );
}
