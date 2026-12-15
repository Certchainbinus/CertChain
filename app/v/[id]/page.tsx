'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { DL, Header, Icon } from '@/components/ui';
import { fmtD, fmtDT, short } from '@/lib/utils';
import { CONTRACT_ADDRESS, OnchainCert, addressUrl, chainReady, getCertificate, txUrl } from '@/lib/chain';
import { PublicCert, api, backend } from '@/lib/api';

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
  // Status dibaca langsung dari kontrak Sepolia, jadi hasilnya sama di perangkat mana pun.
  const useChain = chainReady() && id !== 'TIDAK-DITEMUKAN';
  const [chain, setChain] = useState<{ st: 'idle' | 'loading' | 'ok' | 'error'; c?: OnchainCert }>({ st: useChain ? 'loading' : 'idle' });
  useEffect(() => {
    if (!useChain) return;
    let live = true;
    getCertificate(id)
      .then((c) => live && setChain({ st: 'ok', c }))
      .catch(() => live && setChain({ st: 'error' }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Nama, program studi, dan alasan pencabutan disimpan di server kampus, bukan di blockchain.
  const [meta, setMeta] = useState<PublicCert | null>(null);
  useEffect(() => {
    if (!useChain || id === 'TIDAK-DITEMUKAN') return;
    let live = true;
    backend()
      .then((be) => (be.db ? api<PublicCert>(`/api/certificates/${encodeURIComponent(id)}`) : null))
      .then((m) => live && m && setMeta(m))
      .catch(() => null);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Catat pemeriksaan sekali, setelah hasilnya diketahui (termasuk hasil dari kontrak).
  useEffect(() => {
    if (logged.current || chain.st === 'loading') return;
    logged.current = true;
    const found = chain.st === 'ok' && chain.c && chain.c.status > 0 ? chain.c : null;
    const result = found ? (found.status === 1 ? 'valid' : 'dicabut') : cert && id !== 'TIDAK-DITEMUKAN' ? cert.status : 'tidak';
    a.logCheck(result === 'tidak' ? null : id, via === 'PDF' && hash ? hash : id, via, result);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chain.st]);

  if (chain.st === 'loading') {
    return (
      <div className="screen narrow">
        <Header title="Hasil verifikasi" />
        <div className="pending" aria-live="polite"><span className="spinner" />Memeriksa blockchain Sepolia…</div>
      </div>
    );
  }

  const oc = chain.st === 'ok' && chain.c && chain.c.status > 0 ? chain.c : null;
  // Data demo di browser ini yang kebetulan memakai ID sama dengan data di kontrak tidak ditampilkan.
  const local = oc && cert && !cert.onchain ? undefined : cert;
  // chain = dibaca dari kontrak; demo = data contoh yang tidak tercatat; lokal = kontrak tidak bisa dihubungi.
  const source = oc ? 'chain' : local && !local.onchain ? 'demo' : local && chain.st === 'error' ? 'lokal' : null;
  const s = oc ? (oc.status === 1 ? 'valid' : 'dicabut') : source && local ? local.status : 'tidak';
  const revokedAt = oc?.revokedAt ? new Date(oc.revokedAt * 1000).toISOString() : local?.revokedAt;
  // Kontrak sudah aktif tetapi sertifikat ini hanya data contoh di browser.
  const demo = chainReady() && source === 'demo';
  const text: Record<string, [string, string]> = {
    valid: demo ? ['Valid (data demo)', 'Data contoh, tidak tercatat di blockchain Sepolia.'] : ['Valid', oc ? 'Cocok dengan catatan di blockchain Sepolia.' : 'Cocok dengan catatan blockchain.'],
    dicabut: ['Dicabut', revokedAt ? `Dicabut oleh penerbit pada ${fmtD(revokedAt)}.` : 'Dicabut oleh penerbit.'],
    tidak: [
      'Tidak ditemukan',
      via === 'PDF'
        ? 'Tidak ada sertifikat dengan hash dokumen ini. File mungkin sudah diubah atau palsu.'
        : `Tidak ada sertifikat dengan ID ${id}. Periksa kembali ID atau minta QR dari lulusan.`
    ]
  };
  // Penjelasan dengan bahasa sehari-hari dan apa yang sebaiknya dilakukan pemeriksa.
  const meaning = {
    valid: demo
      ? 'Ini sertifikat contoh untuk mencoba aplikasi. Sertifikat yang diterbitkan kampus lewat MetaMask akan dicek langsung ke blockchain.'
      : `Ijazah ini diterbitkan oleh ${local?.institution ?? meta?.institution ?? 'kampus'} dan datanya sama dengan yang tercatat di blockchain. Ijazah dapat diterima.`,
    dicabut: 'Ijazah ini pernah diterbitkan, tetapi sudah ditarik kembali oleh kampus. Jangan gunakan sebagai bukti kelulusan dan minta ijazah terbaru kepada pemiliknya.',
    tidak:
      via === 'PDF'
        ? 'File ini tidak sama dengan file yang dicatat kampus. Hal ini terjadi jika file diubah, dipalsukan, atau berupa hasil scan ulang dari ijazah kertas. Minta file PDF asli dari lulusan, atau periksa dengan ID atau kode QR.'
        : 'ID ini tidak pernah dicatat oleh kampus mana pun di CertChain. Bisa jadi salah ketik atau dokumennya palsu.'
  }[s];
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
      <p className="meaning"><b>Artinya: </b>{meaning}</p>
      {demo && s === 'dicabut' ? <p className="meta">Ini data demo dan tidak tercatat di blockchain Sepolia.</p> : null}
      {source === 'lokal' ? <p className="meta">Blockchain tidak bisa dihubungi. Hasil diambil dari data di browser ini.</p> : null}

      {oc && !local && meta ? (
        <div style={{ marginTop: 8 }}>
          <DL
            rows={[
              ['ID', id, true],
              ['Nama', meta.name],
              ['Program studi', meta.program],
              ['Dokumen', meta.type],
              ['Penerbit', meta.institution],
              ['Terbit', fmtD(new Date(oc.issuedAt * 1000).toISOString())],
              s === 'dicabut' ? ['Alasan', meta.reason || '—'] : null
            ]}
          />
          <p className="meta">Status dibaca dari blockchain Sepolia. Nama dan program studi dari server kampus. Diperiksa {fmtDT(checkedAt.current)} lewat {via}</p>
          <button type="button" className="btn mt20" onClick={() => router.push(`/v/${encodeURIComponent(id)}/history`)}>
            Lihat riwayat transaksi
          </button>
          <a className="link block" href={txUrl(meta.txHash)} target="_blank" rel="noreferrer">Lihat transaksi di Etherscan</a>
        </div>
      ) : oc && !local ? (
        <div style={{ marginTop: 8 }}>
          <DL
            rows={[
              ['ID', id, true],
              ['Penerbit', short(oc.issuer), true],
              ['Terbit', fmtD(new Date(oc.issuedAt * 1000).toISOString())],
              ['Hash dokumen', short(`0x${oc.docHash}`), true],
              ['Jaringan', 'Sepolia']
            ]}
          />
          <p className="meta">Nama, NIM, dan berkas ijazah tidak disimpan di blockchain. Cocokkan dengan dokumen yang diberikan pelamar.</p>
          <button type="button" className="btn mt20" onClick={() => router.push(`/v/${encodeURIComponent(id)}/history`)}>
            Lihat riwayat
          </button>
          <a className="link block" href={addressUrl(CONTRACT_ADDRESS)} target="_blank" rel="noreferrer">Lihat kontrak di Etherscan</a>
        </div>
      ) : source && cert && local ? (
        <div style={{ marginTop: 8 }}>
          <DL
            rows={[
              ['ID', cert.id, true],
              ['Nama', cert.name],
              ['Program studi', cert.program],
              ['Dokumen', cert.type],
              ['Penerbit', cert.institution],
              ['Terbit', fmtD(cert.issuedAt)],
              s === 'dicabut' ? ['Alasan', cert.reason || '—'] : null
            ]}
          />
          <p className="meta">Diperiksa {fmtDT(checkedAt.current)} lewat {via}</p>
          <button type="button" className="btn mt20" onClick={() => router.push(`/v/${cert.id}/history`)}>
            Lihat riwayat transaksi
          </button>
          {oc && local.onchain ? (
            <a className="link block" href={txUrl(cert.txHash)} target="_blank" rel="noreferrer">Lihat transaksi di Etherscan</a>
          ) : null}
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
