'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { Icon, Tag } from '@/components/ui';
import { emptyDraft } from '@/lib/store';
import { byIssuedDesc, fmtD, short } from '@/lib/utils';

export default function IssuerHome() {
  const a = useApp();
  const router = useRouter();
  const s = a.db.session!;
  const mine = a.db.certs.filter((c) => c.issuer === s.wallet).sort(byIssuedDesc);
  const valid = mine.filter((c) => c.status === 'valid').length;

  return (
    <div className="screen">
      <div className="topline">
        <span>{s.name}</span>
        <Link href="/profile" className="link quiet mono"><span className="dot" />{short(s.wallet)}</Link>
      </div>
      <h1 className="h1">Penerbitan</h1>
      {a.db.settings.paused ? <p className="banner">Penerbitan sedang dijeda oleh admin.</p> : null}
      <div className="stats">
        <div><span className="stat-n">{valid}</span><span className="stat-l">Terbit</span></div>
        <div><span className="stat-n">{mine.length - valid}</span><span className="stat-l">Dicabut</span></div>
        <div><span className="stat-n">{mine.length}</span><span className="stat-l">Total</span></div>
      </div>
      <button type="button" className="btn mt20" onClick={() => { a.setDraft(emptyDraft()); router.push('/issuer/issue'); }}>
        <Icon n="plus" s={18} />Terbitkan sertifikat
      </button>
      <div className="section-h">
        <span>Terbaru</span>
        <Link href="/issuer/certificates" className="link accent">Semua</Link>
      </div>
      {mine.length ? (
        <ul className="list">
          {mine.slice(0, 5).map((c) => (
            <li key={c.id}>
              <Link href={`/v/${c.id}/history`} className="row">
                <span className="main">
                  <span className="t1">{c.name}</span>
                  <span className="t2"><span className="mono">{c.id}</span>, {fmtD(c.issuedAt)}</span>
                </span>
                <Tag s={c.status} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">Belum ada sertifikat. Mulai dengan menerbitkan sertifikat pertama.</p>
      )}
    </div>
  );
}
