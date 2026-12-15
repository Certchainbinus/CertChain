'use client';

import Link from 'next/link';
import RoleGate from '@/components/RoleGate';
import { useApp } from '@/components/AppProvider';
import { DL, Icon, Row } from '@/components/ui';
import { copyText, fmtD } from '@/lib/utils';

function ProfileView() {
  const a = useApp();
  const s = a.db.session!;
  let title: string;
  let sub: string;
  let rows: Row[];

  if (s.role === 'issuer') {
    // Login MetaMask Sepolia memakai wallet asli, jadi data institusi dicocokkan lewat nama.
    const inst = a.db.institutions.find((i) => i.wallet === s.wallet) ?? (s.chain ? a.db.institutions.find((i) => i.name === s.name) : undefined);
    title = 'Institusi';
    sub = 'Biro Akademik';
    rows = [
      ['Status', 'Penerbit disetujui'],
      ['Kode PT', inst?.code || '—'],
      ['Disetujui', inst?.approvedAt ? fmtD(inst.approvedAt) : '—'],
      ['Sertifikat', String(a.db.certs.filter((c) => c.issuer === s.wallet).length)]
    ];
  } else {
    const c = a.db.certs.find((x) => x.email === s.email);
    title = 'Profil';
    sub = s.email || '';
    rows = [
      ['NIM', c?.nim || '—', true],
      ['Program studi', c?.program || '—'],
      ['Kampus', c?.institution || '—'],
      ['Lulus', c?.graduatedAt ? fmtD(c.graduatedAt) : '—']
    ];
  }

  const copy = async () => a.toast((await copyText(s.wallet || '')) ? 'Alamat disalin.' : 'Tidak bisa menyalin di perangkat ini.');

  return (
    <div className="screen narrow">
      <h1 className="h1">{title}</h1>
      <p style={{ margin: '16px 0 0', fontSize: 17, fontWeight: 600 }}>{s.name}</p>
      <p className="sub" style={{ marginTop: 0 }}>{sub}</p>
      <div className="mt16"><DL rows={rows} /></div>
      {s.wallet ? (
        <div>
          <p className="label mt24">Wallet</p>
          <p className="code">{s.wallet}</p>
          <div className="actions" style={{ marginTop: 10 }}>
            <button type="button" className="btn sec sm" onClick={copy}>Salin alamat</button>
          </div>
        </div>
      ) : null}
      <ul className="list top mt24">
        <li>
          <Link href="/info" className="row"><span className="main t1">Bantuan</span><span className="chev"><Icon n="chev" s={16} /></span></Link>
        </li>
        <li>
          <button type="button" className="row" onClick={a.logout}>
            <span className="main t1" style={{ color: 'var(--accent)', fontWeight: 600 }}>Keluar</span>
          </button>
        </li>
      </ul>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RoleGate roles={['issuer', 'holder']}>
      <ProfileView />
    </RoleGate>
  );
}
