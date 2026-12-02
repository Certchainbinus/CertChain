'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { DropZone, Icon, PickedFile, Tag, nimFromName } from '@/components/ui';
import { emptyDraft } from '@/lib/store';
import { byIssuedDesc, fmtD, short } from '@/lib/utils';

export default function IssuerHome() {
  const a = useApp();
  const router = useRouter();
  const s = a.db.session!;
  const [err, setErr] = useState('');
  const mine = a.db.certs.filter((c) => c.issuer === s.wallet).sort(byIssuedDesc);
  const valid = mine.filter((c) => c.status === 'valid').length;
  const month = mine.filter((c) => new Date(c.issuedAt).getMonth() === new Date().getMonth() && new Date(c.issuedAt).getFullYear() === new Date().getFullYear()).length;

  // Dari dasbor versi website: seret PDF, lalu lanjut ke form dengan berkas sudah terpasang.
  const start = (f: PickedFile) => {
    a.setDraft({ ...emptyDraft(), fileName: f.name, fileSize: f.size, hash: f.hash, fileUrl: f.url, converted: f.converted, nim: nimFromName(f.name) });
    router.push('/issuer/issue');
  };

  return (
    <div className="screen">
      <div className="topline">
        <span>{s.name}</span>
        <Link href="/profile" className="link quiet mono"><span className="dot" />{short(s.wallet)}</Link>
      </div>
      <h1 className="h1">Penerbitan</h1>
      {a.db.settings.paused ? <p className="banner">Penerbitan sedang dijeda oleh admin.</p> : null}
      <div className="stats four">
        <div><span className="stat-n">{valid}</span><span className="stat-l">Terbit</span></div>
        <div><span className="stat-n">{mine.length - valid}</span><span className="stat-l">Dicabut</span></div>
        <div><span className="stat-n">{mine.length}</span><span className="stat-l">Total</span></div>
        <div className="d-only-b"><span className="stat-n">{month}</span><span className="stat-l">Bulan ini</span></div>
      </div>
      <button type="button" className="btn mt20 m-only" onClick={() => { a.setDraft(emptyDraft()); router.push('/issuer/issue'); }}>
        <Icon n="plus" s={18} />Terbitkan sertifikat
      </button>

      <div className="dash">
        <section className="dash-main">
          <div className="section-h">
            <span>Terbaru</span>
            <Link href="/issuer/certificates" className="link accent">Semua</Link>
          </div>
          {mine.length ? (
            <>
              <ul className="list m-only">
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
              <table className="tbl d-only">
                <thead>
                  <tr><th>ID</th><th>Nama</th><th>Dokumen</th><th>Terbit</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {mine.slice(0, 8).map((c) => (
                    <tr key={c.id} className="click" onClick={() => router.push(`/v/${c.id}/history`)}>
                      <td className="mono">{c.id}</td>
                      <td>{c.name}</td>
                      <td>{c.type}</td>
                      <td>{fmtD(c.issuedAt)}</td>
                      <td><Tag s={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className="empty">Belum ada sertifikat. Mulai dengan menerbitkan sertifikat pertama.</p>
          )}
        </section>

        <aside className="dash-side d-only">
          <div className="section-h"><span>Unggah cepat</span></div>
          <div className="mt16">
            <DropZone big images title="Unggah PDF atau foto ijazah" hint="Foto otomatis diubah menjadi PDF. Data penerima diisi di langkah berikutnya." onFile={start} onError={setErr} />
          </div>
          {err ? <p className="err-msg">{err}</p> : null}
          <p className="meta">Beri nama file dengan NIM, misalnya 2201234567_ijazah.pdf, supaya NIM terisi otomatis.</p>
        </aside>
      </div>
    </div>
  );
}
