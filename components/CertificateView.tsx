'use client';

import { useRouter } from 'next/navigation';
import { useApp } from './AppProvider';
import { DL, Header, QrImg, Tabs, Tag, verifyUrl } from './ui';
import { fmtD } from '@/lib/utils';

export default function CertificateView({ id }: { id?: string }) {
  const a = useApp();
  const router = useRouter();
  const certs = a.db.certs.filter((c) => c.email === a.db.session?.email).sort((x, y) => x.id.localeCompare(y.id));
  const c = certs.find((x) => x.id === id) || certs[0];
  const fromTab = !id;

  if (!c) {
    return (
      <div className="screen">
        <h1 className="h1">Sertifikat</h1>
        <p className="empty">Belum ada sertifikat atas email ini.</p>
      </div>
    );
  }

  return (
    <div className="screen">
      {fromTab ? <h1 className="h1">{c.type}</h1> : <Header title={c.type} />}
      {fromTab && certs.length > 1 ? (
        <Tabs
          label="Dokumen"
          items={certs.map((x) => [x.id, x.type] as [string, string])}
          value={c.id}
          onChange={(k) => router.push(`/holder/certificate/${k}`)}
        />
      ) : null}
      <div className="split">
      <figure className="docprev" aria-label={`Pratinjau ${c.type} ${c.name}`}>
        <div className="docin">
          <p className="dp-inst">{c.institution}</p>
          <p className="dp-type serif">{c.type === 'Ijazah' ? 'IJAZAH' : 'TRANSKRIP'}</p>
          <p className="dp-name serif">{c.name}</p>
          <p className="dp-prog">{c.program}</p>
          <div className="dp-foot">
            <span className="mono">{c.id}</span>
            <QrImg text={verifyUrl(c.id)} size={56} />
          </div>
        </div>
      </figure>
      <div>
      <div className="mt16">
        <DL rows={[['Status', <Tag key="s" s={c.status} />], ['Lulus', fmtD(c.graduatedAt)], ['Terbit', fmtD(c.issuedAt)]]} />
      </div>
      <div className="actions even">
        <button type="button" className="btn" onClick={() => router.push(`/holder/share?id=${c.id}`)}>
          Bagikan
        </button>
        {a.db.session?.api && c.hasFile ? (
          <a className="btn sec" href={`/api/certificates/${encodeURIComponent(c.id)}/file`} target="_blank" rel="noreferrer">
            Unduh PDF
          </a>
        ) : (
          <button
            type="button"
            className="btn sec"
            onClick={() => a.toast(a.db.session?.api ? 'File PDF untuk sertifikat ini belum tersimpan di server kampus.' : 'Unduh PDF tersedia untuk akun lulusan asli. Akun demo tidak menyimpan file.')}
          >
            Unduh PDF
          </button>
        )}
      </div>
      <button type="button" className="link block" onClick={() => router.push(`/v/${c.id}/history`)}>
        Bukti blockchain
      </button>
      </div>
      </div>
    </div>
  );
}
