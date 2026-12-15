'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/AppProvider';
import { DL, Header, PdfPreview, Steps } from '@/components/ui';
import { NETWORKS, fmtD, short } from '@/lib/utils';
import { CONTRACT_ADDRESS } from '@/lib/chain';

export default function IssueReviewPage() {
  const a = useApp();
  const d = a.draft;
  const [ok, setOk] = useState(false);

  if (!d.hash) {
    return (
      <div className="screen">
        <Header title="Tinjau" />
        <p className="empty">Berkas belum ada. Data yang sudah diisi masih tersimpan, tinggal unggah ulang berkasnya.</p>
        <Link href="/issuer/issue" className="btn mt20">Kembali ke form</Link>
      </div>
    );
  }

  const sign = () => {
    const st = a.dbRef.current!;
    const real = !!st.session?.chain;
    a.openWallet({
      real,
      rows: [
        ['Aksi', 'Terbitkan sertifikat'],
        ['Penerima', d.name],
        ['Kontrak', short(real ? CONTRACT_ADDRESS : st.settings.contract), true],
        ['Jaringan', real ? 'Sepolia' : NETWORKS[st.settings.network]],
        ['Biaya gas', real ? 'Ditampilkan di MetaMask' : '≈ 0,00042 SepoliaETH']
      ],
      run: () => a.issue(),
      onReject: () => a.toast('Transaksi dibatalkan. Tidak ada perubahan.')
    });
  };

  return (
    <div className="screen">
      <Header title="Tinjau" />
      <Steps at={1} />
      <div className="split">
      <div>
      <div className="mt20">
        <DL
          rows={[
            ['Nama', d.name],
            ['NIM', d.nim, true],
            ['Email', d.email],
            ['Program studi', d.program],
            ['Dokumen', d.type],
            ['Tanggal lulus', fmtD(d.grad)],
            ['Berkas', d.fileName]
          ]}
        />
      </div>
      <p className="label mt20">Hash SHA-256</p>
      <p className="code">{(d.hash.match(/.{1,8}/g) || []).join(' ')}</p>
      <label className="check">
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        <span>Data sudah benar. Hash tidak bisa diubah setelah dicatat.</span>
      </label>
      <div className="actions">
        <button type="button" className="btn sec" onClick={a.goBack}>Ubah</button>
        <button type="button" className="btn" disabled={!ok} onClick={sign}>Tanda tangani dan terbitkan</button>
      </div>
      </div>
      <div className="mt20">
        <PdfPreview url={d.fileUrl} title={`Pratinjau ${d.fileName}`} />
      </div>
      </div>
    </div>
  );
}
