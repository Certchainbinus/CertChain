'use client';

import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { TAGS, Tabs } from '@/components/ui';
import type { Tx, TxType } from '@/lib/types';
import { byAtDesc, dayLabel, fmtT, short } from '@/lib/utils';
import { getEvents, txUrl } from '@/lib/chain';

const GROUPS: Record<string, TxType[]> = {
  terbit: ['terbit'],
  cabut: ['cabut'],
  admin: ['setuju', 'nonaktifkan', 'jeda'],
  gagal: ['gagal']
};

export default function TransactionsPage() {
  const a = useApp();
  const [f, setF] = useState('semua');
  const chain = !!a.db.session?.chain;
  const [events, setEvents] = useState<Tx[] | null>(null);
  const [loadErr, setLoadErr] = useState('');
  // Admin dengan wallet asli: log dibaca dari event kontrak Sepolia, bukan dari data browser.
  useEffect(() => {
    if (!chain) return;
    getEvents()
      .then((ev) =>
        setEvents(
          ev.map((e) => ({
            hash: e.hash,
            block: e.block,
            at: e.at,
            type: (e.type === 'owner' ? 'setuju' : e.type) as TxType,
            label: e.label,
            ref: e.ref.startsWith('0x') ? short(e.ref) : e.ref,
            inst: e.actor ? short(e.actor) : 'Admin'
          }))
        )
      )
      .catch(() => setLoadErr('Log tidak bisa dibaca dari blockchain. Coba muat ulang halaman.'));
  }, [chain]);
  const source = chain ? events ?? [] : a.db.tx;
  const items = source.filter((t) => f === 'semua' || GROUPS[f].includes(t.type)).sort(byAtDesc);

  return (
    <div className="screen">
      <h1 className="h1">Log transaksi</h1>
      {chain ? <p className="t2" style={{ margin: '4px 0 0' }}>Dibaca langsung dari event kontrak di Sepolia.</p> : null}
      <Tabs
        label="Jenis"
        items={[['semua', 'Semua'], ['terbit', 'Penerbitan'], ['cabut', 'Pencabutan'], ['admin', 'Admin'], ['gagal', 'Gagal']]}
        value={f}
        onChange={setF}
      />
      {items.length ? (
        <>
        <table className="tbl d-only">
          <thead>
            <tr><th>Waktu</th><th>Aktivitas</th><th>Referensi</th><th className="opt">Institusi</th><th>Tx hash</th><th className="opt">Blok</th></tr>
          </thead>
          <tbody>
            {items.slice(0, 100).map((t) => (
              <tr key={t.hash}>
                <td>{dayLabel(t.at)}, {fmtT(t.at)}</td>
                <td><span className={`txt-${(TAGS[t.type] || ['', 'info'])[1]}`} style={{ fontWeight: 600 }}>{t.label}</span></td>
                <td>{t.ref}</td>
                <td className="opt">{t.inst && t.inst !== 'Admin' ? t.inst : 'Admin platform'}</td>
                <td className="mono">{chain ? <a className="link" href={txUrl(t.hash)} target="_blank" rel="noreferrer">{short(t.hash)}</a> : short(t.hash)}</td>
                <td className="mono opt">{t.block.toLocaleString('id-ID')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="list m-only">
          {items.slice(0, 60).map((t) => (
            <li key={t.hash} style={{ padding: '10px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span className={`t1 txt-${(TAGS[t.type] || ['', 'info'])[1]}`} style={{ fontWeight: 600 }}>{t.label}</span>
                <span className="t2">{dayLabel(t.at)}, {fmtT(t.at)}</span>
              </div>
              <span className="t1" style={{ fontWeight: 400 }}>{t.ref}{t.inst && t.inst !== 'Admin' ? `, ${t.inst}` : ''}</span>
              <span className="t2 mono">{short(t.hash)}, blok {t.block.toLocaleString('id-ID')}</span>
            </li>
          ))}
        </ul>
        </>
      ) : (
        <p className="empty">{loadErr || (chain && events === null ? 'Membaca log dari blockchain…' : 'Belum ada transaksi.')}</p>
      )}
    </div>
  );
}
