'use client';

import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Header, QrImg, Tabs, verifyUrl } from '@/components/ui';
import { copyText } from '@/lib/utils';

export default function SharePage({ searchParams }: { searchParams: { id?: string } }) {
  const a = useApp();
  const certs = a.db.certs.filter((c) => c.email === a.db.session?.email).sort((x, y) => x.id.localeCompare(y.id));
  const [id, setId] = useState(searchParams?.id || certs[0]?.id);
  const c = certs.find((x) => x.id === id);
  // Halaman ini dirender statis, jadi searchParams dari props kosong di Vercel. ?id dibaca langsung dari URL.
  const [linked, setLinked] = useState(searchParams?.id || '');
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get('id');
    if (v) {
      setLinked(v);
      setId(v);
    }
  }, []);
  const fromTab = !linked;

  if (!c) {
    return (
      <div className="screen">
        <h1 className="h1">QR Saya</h1>
        <p className="empty">Belum ada sertifikat untuk dibagikan.</p>
      </div>
    );
  }

  const url = verifyUrl(c.id);
  const copy = async () => a.toast((await copyText(url)) ? 'Tautan disalin.' : 'Tidak bisa menyalin di perangkat ini.');
  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: `${c.type} ${c.name}`, text: `Verifikasi ${c.type.toLowerCase()} saya di CertChain.`, url });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return;
    }
    copy();
  };

  return (
    <div className="screen">
      {fromTab ? <h1 className="h1">QR Saya</h1> : <Header title="QR Saya" />}
      {certs.length > 1 ? (
        <Tabs label="Dokumen" items={certs.map((x) => [x.id, x.type] as [string, string])} value={c.id} onChange={setId} />
      ) : null}
      <div className="split">
      <div className="qrbox">
        <div className="frame"><QrImg text={url} size={220} /></div>
        <p className="mono" style={{ margin: '12px 0 0', fontSize: 16, fontWeight: 500 }}>{c.id}</p>
      </div>
      <div>
      <label className="label mt24" htmlFor="lnk">Tautan verifikasi</label>
      <div style={{ display: 'flex', gap: 8 }}>
        <input id="lnk" className="input mono" style={{ fontSize: 13, background: 'var(--sunk)' }} readOnly value={url} />
        <button type="button" className="btn sec sm" onClick={copy}>Salin</button>
      </div>
      <button type="button" className="btn mt16" onClick={share}>Bagikan</button>
      <p className="meta" style={{ fontSize: 13, color: 'var(--muted)' }}>Pemeriksa hanya melihat status, nama, program studi, dan penerbit.</p>
      </div>
      </div>
    </div>
  );
}
