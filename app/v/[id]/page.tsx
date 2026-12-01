'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { DL, Header, Icon } from '@/components/ui';
import { fmtD, fmtDT } from '@/lib/utils';

export default function ResultPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { via?: string; hash?: string };
}) {
  const a = useApp();
  const router = useRouter();
  const id = decodeURIComponent(params.id).toUpperCase();
  const cert = a.db.certs.find((c) => c.id === id);
  const via = searchParams?.via || 'tautan';
  const hash = searchParams?.hash;
  const logged = useRef(false);
  const checkedAt = useRef(new Date().toISOString());

  // Dibuka langsung dari tautan atau QR kamera HP: catat sebagai pemeriksaan.
  useEffect(() => {
    if (!searchParams?.via && !logged.current) {
      logged.current = true;
      a.logCheck(cert, id, 'tautan');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const s = cert ? cert.status : 'tidak';
  const text: Record<string, [string, string]> = {
    valid: ['Valid', 'Cocok dengan catatan blockchain.'],
    dicabut: ['Dicabut', cert?.revokedAt ? `Dicabut oleh penerbit pada ${fmtD(cert.revokedAt)}.` : 'Dicabut oleh penerbit.'],
    tidak: [
      'Tidak ditemukan',
      via === 'PDF'
        ? 'Tidak ada sertifikat dengan hash dokumen ini. File mungkin sudah diubah atau palsu.'
        : `Tidak ada sertifikat dengan ID ${id}. Periksa kembali ID atau minta QR dari lulusan.`
    ]
  };
  const cls = { valid: 'ok', dicabut: 'warn', tidak: 'bad' }[s];
  const icon = { valid: 'check', dicabut: 'alert', tidak: 'x' }[s];

  return (
    <div className="screen narrow">
      <Header title="Hasil verifikasi" />
      <section className={`band ${cls}`} aria-live="polite">
        <div className="band-h">
          <Icon n={icon} s={26} />
          <h2 className="band-t">{text[s][0]}</h2>
        </div>
        <p className="band-d">{text[s][1]}</p>
      </section>

      {cert ? (
        <div style={{ marginTop: 8 }}>
          <DL
            rows={[
              ['ID', cert.id, true],
              ['Nama', cert.name],
              ['Program studi', cert.program],
              ['Dokumen', cert.type],
              ['Penerbit', cert.institution],
              ['Terbit', fmtD(cert.issuedAt)],
              cert.status === 'dicabut' ? ['Alasan', cert.reason || '—'] : null
            ]}
          />
          <p className="meta">Diperiksa {fmtDT(checkedAt.current)} lewat {via}</p>
          <button type="button" className="btn mt20" onClick={() => router.push(`/v/${cert.id}/history`)}>
            Lihat riwayat transaksi
          </button>
        </div>
      ) : (
        <div>
          {hash ? (
            <>
              <p className="label mt20">Hash dokumen</p>
              <p className="code">{hash}</p>
            </>
          ) : null}
          <button type="button" className="btn mt20" onClick={() => router.push(via === 'PDF' ? '/verify?tab=pdf' : '/verify')}>
            Coba lagi
          </button>
        </div>
      )}
      <button type="button" className="link block" onClick={() => router.push('/verify')}>
        Verifikasi sertifikat lain
      </button>
    </div>
  );
}
