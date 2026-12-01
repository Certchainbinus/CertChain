'use client';

import Link from 'next/link';
import { useApp } from '@/components/AppProvider';
import { DL } from '@/components/ui';
import { ADMIN_WALLET, NETWORKS, fmtD, short } from '@/lib/utils';

export default function AdminHome() {
  const a = useApp();
  const ins = a.db.institutions;
  const pending = ins.filter((i) => i.status === 'menunggu');
  const today = a.db.tx.filter((t) => new Date(t.at).toDateString() === new Date().toDateString()).length;
  const failed = a.db.tx.filter((t) => t.type === 'gagal').length;

  return (
    <div className="screen">
      <div className="topline">
        <span>Admin platform</span>
        <span className="mono" style={{ color: 'var(--ink)' }}>{short(ADMIN_WALLET)}</span>
      </div>
      <h1 className="h1">Ringkasan</h1>
      {a.db.settings.paused ? <p className="banner">Penerbitan sedang dijeda.</p> : null}
      <div className="stats two four-d">
        <div><span className="stat-n">{ins.filter((i) => i.status === 'aktif').length}</span><span className="stat-l">Institusi aktif</span></div>
        <div><span className="stat-n accent">{pending.length}</span><span className="stat-l">Menunggu persetujuan</span></div>
        <div><span className="stat-n">{today}</span><span className="stat-l">Transaksi hari ini</span></div>
        <div><span className="stat-n">{failed}</span><span className="stat-l">Transaksi gagal</span></div>
      </div>
      <div className="dash">
      <section className="dash-side">
      <div className="section-h"><span>Blockchain</span></div>
      <div className="mt16">
        <DL rows={[['Jaringan', NETWORKS[a.db.settings.network]], ['Kontrak', short(a.db.settings.contract), true], ['Blok terakhir', a.db.block.toLocaleString('id-ID'), true]]} />
      </div>
      </section>
      <section className="dash-main">
      <div className="section-h">
        <span>Perlu persetujuan</span>
        <Link href="/admin/institutions" className="link accent">Semua</Link>
      </div>
      {pending.length ? (
        <ul className="list">
          {pending.map((i) => (
            <li key={i.id}>
              <Link href="/admin/institutions" className="row">
                <span className="main">
                  <span className="t1">{i.name}</span>
                  <span className="t2">Diajukan {i.submittedAt ? fmtD(i.submittedAt) : '—'}</span>
                </span>
                <span className="t1" style={{ color: 'var(--accent)', fontWeight: 600 }}>Tinjau</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">Tidak ada pengajuan baru.</p>
      )}
      </section>
      </div>
    </div>
  );
}
