'use client';

import { useApp } from '@/components/AppProvider';
import { TAGS } from '@/components/ui';
import { byAtDesc, dayLabel, fmtT, groupByDay, short } from '@/lib/utils';

export default function IssuerLogPage() {
  const a = useApp();
  const s = a.db.session!;
  const items = a.db.tx.filter((t) => t.inst === s.name && ['terbit', 'cabut', 'gagal'].includes(t.type)).sort(byAtDesc);

  return (
    <div className="screen">
      <h1 className="h1">Log penerbitan</h1>
      {items.length ? (
        <>
          <div className="m-only">
            {groupByDay(items).map((g) => (
              <section key={g.day}>
                <h2 className="section-h">{g.day}</h2>
                <ul className="list">
                  {g.items.map((t) => (
                    <li key={t.hash}>
                      <div className="row" style={{ cursor: 'default' }}>
                        <span className="time">{fmtT(t.at)}</span>
                        <span className="main">
                          <span className="t1"><span className={`txt-${TAGS[t.type][1]}`} style={{ fontWeight: 600 }}>{t.label}</span>, {t.ref}</span>
                          <span className="t2 mono">{short(t.hash)}</span>
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <table className="tbl d-only mt20">
            <thead>
              <tr><th>Waktu</th><th>Aktivitas</th><th>Referensi</th><th>Tx hash</th><th className="opt">Blok</th></tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.hash}>
                  <td>{dayLabel(t.at)}, {fmtT(t.at)}</td>
                  <td><span className={`txt-${TAGS[t.type][1]}`} style={{ fontWeight: 600 }}>{t.label}</span></td>
                  <td>{t.ref}</td>
                  <td className="mono">{short(t.hash)}</td>
                  <td className="mono opt">{t.block.toLocaleString('id-ID')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <p className="empty">Belum ada aktivitas.</p>
      )}
    </div>
  );
}
