'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { DL, Header, Icon, QrImg, verifyUrl } from '@/components/ui';
import { emptyDraft } from '@/lib/store';
import { copyText, fmtDT, short } from '@/lib/utils';
import { txUrl } from '@/lib/chain';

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

  // Program studi, jenis dokumen, dan tanggal lulus dipakai lagi supaya kampus tidak mengisi ulang untuk satu angkatan.
  const again = () => {
    a.setDraft({ ...emptyDraft(), program: c.program, type: c.type, grad: c.graduatedAt.slice(0, 10), carried: true });
    router.push('/issuer/issue');
  };

  // Hasil penyimpanan ke server (email, akun lulusan, file PDF) untuk sertifikat yang baru saja terbit.
  const note = a.issuedNote?.id === c.id ? a.issuedNote : null;
  const subtitle = note
    ? note.saved
      ? note.emailed
        ? `${c.name} sudah diberi tahu lewat email${note.holderCreated ? ', termasuk akun lulusannya' : ''}.`
        : 'Data tersimpan di server, tetapi email pemberitahuan belum terkirim.'
      : `Tercatat di blockchain, tetapi data pelengkap gagal disimpan ke server: ${note.error}`
    : c.onchain
      ? 'Tercatat di blockchain Sepolia.'
      : 'Mode demo: transaksi dan email hanya disimulasikan.';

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
      <p className="sub">{subtitle}</p>
      {note?.tempPassword ? (
        <div className="note">
          Akun lulusan sudah dibuat, tetapi email tidak terkirim. Serahkan kata sandi sementara ini langsung ke {c.name}. Kata sandi hanya ditampilkan sekali.
          <p className="code mt16">{c.email} / {note.tempPassword}</p>
        </div>
      ) : null}
      <div className="split">
        <div className="issued">
          <div className="frame"><QrImg text={verifyUrl(c.id)} size={132} /></div>
          <div className="main">
            <span className="t2">ID sertifikat</span>
            <span className="mono" style={{ fontSize: 17, fontWeight: 500 }}>{c.id}</span>
            <div className="mt16"><button type="button" className="btn sec sm" onClick={copy}>Salin tautan</button></div>
          </div>
        </div>
        <div>
          <div className="mt24">
            <DL rows={[['Penerima', c.name], ['Dokumen', `${c.type}, ${c.program}`], ['Tx hash', short(c.txHash), true], ['Blok', c.block.toLocaleString('id-ID'), true], ['Waktu', fmtDT(c.issuedAt)]]} />
            {c.onchain ? (
              <a className="link block" href={txUrl(c.txHash)} target="_blank" rel="noreferrer">Lihat transaksi di Sepolia Etherscan</a>
            ) : null}
          </div>
          {a.issuedFile?.id === c.id ? (
            <div className="note">
              Berikan file PDF yang tercatat ini ke lulusan. Verifikasi lewat PDF hanya cocok dengan file yang sama persis, bukan hasil scan ulang.
              <a href={a.issuedFile.url} download={a.issuedFile.name} className="btn sec sm mt16">Unduh PDF yang tercatat</a>
            </div>
          ) : null}
          <button type="button" className="btn mt24" onClick={again}>Terbitkan lagi untuk angkatan yang sama</button>
          <Link href="/issuer/certificates" className="link block">Ke daftar sertifikat</Link>
        </div>
      </div>
    </div>
  );
}
