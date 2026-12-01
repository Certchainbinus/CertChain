'use client';

import { useApp } from '@/components/AppProvider';
import { DL, Header, Icon, Tag } from '@/components/ui';
import { NETWORKS, copyText, fmtDT, short } from '@/lib/utils';

export default function HistoryPage({ params }: { params: { id: string } }) {
  const a = useApp();
  const id = decodeURIComponent(params.id).toUpperCase();
  const c = a.db.certs.find((x) => x.id === id);

  if (!c) {
    return (
      <div className="screen narrow">
        <Header title="Riwayat" />
        <p className="empty">Sertifikat tidak ditemukan.</p>
      </div>
    );
  }

  const events = [{ t: 'Dicatat di blockchain', d: `${fmtDT(c.issuedAt)}, wallet ${short(c.issuer)}`, col: 'var(--accent)' }];
  if (c.status === 'dicabut' && c.revokedAt) {
    events.push({ t: 'Dicabut', d: `${fmtDT(c.revokedAt)}${c.reason ? `, ${c.reason}` : ''}`, col: 'var(--warn)' });
  }
  events.push({
    t: `Status saat ini: ${c.status === 'valid' ? 'Valid' : 'Dicabut'}`,
    d: 'Dibaca dari smart contract',
    col: c.status === 'valid' ? 'var(--ok)' : 'var(--warn)'
  });

  const copy = async (t: string) => a.toast((await copyText(t)) ? 'Disalin.' : 'Tidak bisa menyalin di perangkat ini.');

  return (
    <div className="screen narrow">
      <Header title="Riwayat" />
      <div className="topline" style={{ paddingBottom: 14, borderBottom: '1px solid var(--line)' }}>
        <span>
          <span className="t1" style={{ color: 'var(--ink)' }}>{c.name}</span>
          <span className="t2 mono">{c.id}</span>
        </span>
        <Tag s={c.status} />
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
      <details className="txd" open>
        <summary>Detail transaksi<Icon n="down" s={16} /></summary>
        <DL
          rows={[
            ['Tx hash', short(c.txHash), true],
            ['Blok', c.block.toLocaleString('id-ID'), true],
            ['Waktu', fmtDT(c.issuedAt)],
            ['Jaringan', NETWORKS[a.db.settings.network]],
            ['Hash dokumen', short(c.docHash), true],
            ['Kontrak', short(a.db.settings.contract), true],
            ['Penerbit', short(c.issuer), true]
          ]}
        />
      </details>
      <div className="actions even">
        <button type="button" className="btn sec" onClick={() => copy(c.txHash)}>Salin tx hash</button>
        <button type="button" className="btn sec" onClick={() => copy(c.docHash)}>Salin hash dokumen</button>
      </div>
    </div>
  );
}
