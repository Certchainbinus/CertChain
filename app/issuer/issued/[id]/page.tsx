'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { DL, Header, Icon, QrImg, verifyUrl } from '@/components/ui';
import { emptyDraft } from '@/lib/store';
import { copyText, fmtDT, short } from '@/lib/utils';

export default function IssuedPage({ params }: { params: { id: string } }) {
  const a = useApp();
  const router = useRouter();
  const c = a.db.certs.find((x) => x.id === decodeURIComponent(params.id));

  if (!c) {
    return (
      <div className="screen">
        <Header title="Sertifikat" />
        <p className="empty">Sertifikat tidak ditemukan.</p>
      </div>
    );
  }

  const copy = async () => a.toast((await copyText(verifyUrl(c.id))) ? 'Tautan verifikasi disalin.' : 'Tidak bisa menyalin di perangkat ini.');

  return (
    <div className="screen">
      <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '8px -12px 0' }}>
        <button type="button" className="icon-btn" aria-label="Tutup" onClick={() => router.replace('/issuer')}><Icon n="x" /></button>
      </div>
      <div className="band-h txt-ok">
        <Icon n="check" s={26} />
        <h1 className="h2t" style={{ color: 'var(--ink)', fontSize: 28 }}>Sertifikat terbit</h1>
      </div>
      <p className="sub">{c.name} sudah diberi tahu lewat email.</p>
      <div className="issued">
        <div className="frame"><QrImg text={verifyUrl(c.id)} size={132} /></div>
        <div className="main">
          <span className="t2">ID sertifikat</span>
          <span className="mono" style={{ fontSize: 17, fontWeight: 500 }}>{c.id}</span>
          <div className="mt16"><button type="button" className="btn sec sm" onClick={copy}>Salin tautan</button></div>
        </div>
      </div>
      <div className="mt24">
        <DL rows={[['Penerima', c.name], ['Tx hash', short(c.txHash), true], ['Blok', c.block.toLocaleString('id-ID'), true], ['Waktu', fmtDT(c.issuedAt)]]} />
      </div>
      <button type="button" className="btn mt24" onClick={() => { a.setDraft(emptyDraft()); router.push('/issuer/issue'); }}>Terbitkan lagi</button>
      <Link href="/issuer/certificates" className="link block">Ke daftar sertifikat</Link>
    </div>
  );
}
