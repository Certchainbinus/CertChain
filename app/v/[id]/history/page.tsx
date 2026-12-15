'use client';

import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { DL, Header, Icon, Tag } from '@/components/ui';
import { NETWORKS, copyText, fmtDT, short } from '@/lib/utils';
import { CONTRACT_ADDRESS, OnchainCert, addressUrl, chainReady, getCertificate, txUrl } from '@/lib/chain';

export default function HistoryPage({ params }: { params: { id: string } }) {
  const a = useApp();
  const id = decodeURIComponent(params.id).toUpperCase();
  const c = a.db.certs.find((x) => x.id === id);
  // Untuk sertifikat Sepolia, status dibaca dari kontrak (bisa saja dicabut dari perangkat lain).
  const needChain = chainReady() && (!c || !!c.onchain);
  const [oc, setOc] = useState<OnchainCert | null | undefined>(needChain ? undefined : null);
  useEffect(() => {
    if (!needChain) return;
    getCertificate(id)
      .then((x) => setOc(x.status ? x : null))
      .catch(() => setOc(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const copy = async (t: string) => a.toast((await copyText(t)) ? 'Disalin.' : 'Tidak bisa menyalin di perangkat ini.');

  if (oc === undefined) {
    return (
      <div className="screen narrow">
        <Header title="Riwayat" />
        <div className="pending" aria-live="polite"><span className="spinner" />Membaca kontrak di Sepolia…</div>
      </div>
    );
  }

  if (!c && oc) {
    const at = (t: number) => fmtDT(new Date(t * 1000).toISOString());
    return (
      <div className="screen narrow">
        <Header title="Riwayat" />
        <div className="topline" style={{ paddingBottom: 14, borderBottom: '1px solid var(--line)' }}>
          <span className="t1 mono" style={{ color: 'var(--ink)' }}>{id}</span>
          <Tag s={oc.status === 2 ? 'dicabut' : 'valid'} />
        </div>
        <ol className="timeline">
          <li>
            <div className="rail"><i style={{ background: 'var(--accent)' }} /><b /></div>
            <div className="ev">
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Dicatat di blockchain</p>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>{at(oc.issuedAt)}, wallet {short(oc.issuer)}</p>
            </div>
          </li>
          {oc.status === 2 ? (
            <li>
              <div className="rail"><i style={{ background: 'var(--warn)' }} /><b /></div>
              <div className="ev">
                <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Dicabut</p>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>{at(oc.revokedAt)}</p>
              </div>
            </li>
          ) : null}
        </ol>
        <DL
          rows={[
            ['Hash dokumen', short(`0x${oc.docHash}`), true],
            ['Penerbit', short(oc.issuer), true],
            ['Kontrak', short(CONTRACT_ADDRESS), true],
            ['Jaringan', 'Sepolia']
          ]}
        />
        <p className="meta">Data ini dibaca langsung dari kontrak. Tx hash tersimpan di catatan kampus penerbit.</p>
        <div className="actions even">
          <a className="btn sec" href={addressUrl(CONTRACT_ADDRESS)} target="_blank" rel="noreferrer">Lihat kontrak di Etherscan</a>
          <button type="button" className="btn sec" onClick={() => copy(`0x${oc.docHash}`)}>Salin hash dokumen</button>
        </div>
      </div>
    );
  }

  if (!c) {
    return (
      <div className="screen narrow">
        <Header title="Riwayat" />
        <p className="empty">Sertifikat tidak ditemukan.</p>
      </div>
    );
  }

  const cs = oc ? (oc.status === 2 ? 'dicabut' : 'valid') : c.status;
  const revokedAt = c.revokedAt ?? (oc?.revokedAt ? new Date(oc.revokedAt * 1000).toISOString() : undefined);
  const events = [{ t: 'Dicatat di blockchain', d: `${fmtDT(c.issuedAt)}, wallet ${short(c.issuer)}`, col: 'var(--accent)' }];
  if (cs === 'dicabut' && revokedAt) {
    events.push({ t: 'Dicabut', d: `${fmtDT(revokedAt)}${c.reason ? `, ${c.reason}` : ''}`, col: 'var(--warn)' });
  }
  events.push({
    t: `Status saat ini: ${cs === 'valid' ? 'Valid' : 'Dicabut'}`,
    d: 'Dibaca dari smart contract',
    col: cs === 'valid' ? 'var(--ok)' : 'var(--warn)'
  });

  return (
    <div className="screen narrow">
      <Header title="Riwayat" />
      <div className="topline" style={{ paddingBottom: 14, borderBottom: '1px solid var(--line)' }}>
        <span>
          <span className="t1" style={{ color: 'var(--ink)' }}>{c.name}</span>
          <span className="t2 mono">{c.id}</span>
        </span>
        <Tag s={cs} />
      </div>
      <ol className="timeline">
        {events.map((e) => (
          <li key={e.t}>
            <div className="rail"><i style={{ background: e.col }} /><b /></div>
            <div className="ev">
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{e.t}</p>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>{e.d}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="meaning">
        <b>Artinya: </b>
        {cs === 'dicabut'
          ? `ijazah ini dicatat oleh ${c.institution} pada ${fmtDT(c.issuedAt)}, lalu dicabut. Kedua kejadian tercatat dan tidak bisa dihapus.`
          : `ijazah ini dicatat oleh ${c.institution} pada ${fmtDT(c.issuedAt)} dan sejak itu tidak pernah diubah.`}
      </p>
      <details className="txd" open>
        <summary>Detail transaksi<Icon n="down" s={16} /></summary>
        <DL
          rows={[
            ['Tx hash', short(c.txHash), true],
            ['Blok', c.block.toLocaleString('id-ID'), true],
            ['Waktu', fmtDT(c.issuedAt)],
            ['Jaringan', c.onchain ? 'Sepolia' : `${NETWORKS[a.db.settings.network]} (demo)`],
            ['Hash dokumen', short(c.docHash), true],
            ['Kontrak', short(c.onchain ? CONTRACT_ADDRESS : a.db.settings.contract), true],
            ['Penerbit', short(c.issuer), true]
          ]}
        />
      </details>
      <details className="gloss" open>
        <summary>Apa arti istilah di atas?<Icon n="down" s={16} /></summary>
        <dl>
          <dt>Tx hash</dt><dd>Kode unik transaksi saat ijazah dicatat. Kode ini bisa dicari di penjelajah blockchain seperti Sepolia Etherscan.</dd>
          <dt>Blok</dt><dd>Nomor kelompok data di blockchain tempat transaksi ini disimpan. Data yang sudah masuk blok tidak bisa diubah.</dd>
          <dt>Hash dokumen</dt><dd>Sidik jari file PDF ijazah. Jika isi file berubah sedikit saja, hash-nya ikut berubah.</dd>
          <dt>Kontrak</dt><dd>Alamat smart contract CertChain yang menyimpan data sertifikat.</dd>
          <dt>Penerbit</dt><dd>Alamat wallet kampus yang menandatangani penerbitan ijazah ini.</dd>
        </dl>
      </details>
      <div className="actions even">
        <button type="button" className="btn sec" onClick={() => copy(c.txHash)}>Salin tx hash</button>
        <button type="button" className="btn sec" onClick={() => copy(c.docHash)}>Salin hash dokumen</button>
      </div>
      {c.onchain ? (
        <a className="link block" href={txUrl(c.txHash)} target="_blank" rel="noreferrer">Buka transaksi di Sepolia Etherscan</a>
      ) : null}
    </div>
  );
}
