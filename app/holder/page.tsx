'use client';

import Link from 'next/link';
import { useApp } from '@/components/AppProvider';
import { Icon, QrImg, Tag, verifyUrl } from '@/components/ui';
import { byAtDesc, dayLabel, fmtD, fmtT } from '@/lib/utils';

export default function HolderHome() {
  const a = useApp();
  const s = a.db.session!;
  const certs = a.db.certs.filter((c) => c.email === s.email).sort((x, y) => x.id.localeCompare(y.id));
  const ids = certs.map((c) => c.id);
  const last = a.db.vlogs.filter((v) => v.id && ids.includes(v.id)).sort(byAtDesc)[0];

  return (
    <div className="screen">
      <div className="topline"><span>{certs[0]?.institution}</span></div>
      <h1 className="h1">Halo, {s.name.split(' ')[0]}</h1>
      <h2 className="section-h">Sertifikat saya</h2>
      {certs.length ? (
        <>
          <div className="cards d-only">
            {certs.map((c) => (
              <article key={c.id} className="card">
                <figure className="docprev" aria-label={`Pratinjau ${c.type} ${c.name}`}>
                  <div className="docin">
                    <p className="dp-inst">{c.institution}</p>
                    <p className="dp-type serif">{c.type === 'Ijazah' ? 'IJAZAH' : 'TRANSKRIP'}</p>
                    <p className="dp-name serif">{c.name}</p>
                    <p className="dp-prog">{c.program}</p>
                    <div className="dp-foot">
                      <span className="mono">{c.id}</span>
                      <QrImg text={verifyUrl(c.id)} size={48} />
                    </div>
                  </div>
                </figure>
                <div className="card-b">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="t1 big">{c.type}</span>
                    <Tag s={c.status} />
                  </span>
                  <span className="t2">Terbit {fmtD(c.issuedAt)}</span>
                  <div className="actions">
                    <Link href={`/holder/certificate/${c.id}`} className="btn sec sm">Detail</Link>
                    <Link href={`/holder/share?id=${c.id}`} className="btn sm">Bagikan</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <ul className="list m-only">
            {certs.map((c) => (
              <li key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Link href={`/holder/certificate/${c.id}`} className="row" style={{ minHeight: 76 }}>
                  <span className="main">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="t1 big">{c.type}</span>
                      <Tag s={c.status} />
                    </span>
                    <span className="t2"><span className="mono">{c.id}</span>, terbit {fmtD(c.issuedAt)}</span>
                  </span>
                </Link>
                <Link href={`/holder/share?id=${c.id}`} className="icon-btn" style={{ border: '1px solid var(--ink)' }} aria-label={`Tampilkan QR ${c.type}`}>
                  <Icon n="qr" s={18} />
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/holder/share" className="btn mt24 m-only">Bagikan ke perusahaan</Link>
        </>
      ) : (
        <p className="empty">Belum ada sertifikat atas email ini. Hubungi bagian akademik kampus.</p>
      )}
      {last ? (
        <ul className="list top mt16">
          <li>
            <Link href="/holder/history" className="row" style={{ minHeight: 48 }}>
              <span className="main t1">Terakhir diperiksa</span>
              <span className="t2" style={{ fontSize: 14 }}>{dayLabel(last.at)}, {fmtT(last.at)}</span>
            </Link>
          </li>
        </ul>
      ) : null}
    </div>
  );
}
