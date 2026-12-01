'use client';

import { useApp } from '@/components/AppProvider';
import { Tag } from '@/components/ui';
import type { Certificate } from '@/lib/types';
import { byAtDesc, fmtT, groupByDay } from '@/lib/utils';

export default function HolderHistoryPage() {
  const a = useApp();
  const byId: Record<string, Certificate> = {};
  a.db.certs.filter((c) => c.email === a.db.session?.email).forEach((c) => { byId[c.id] = c; });
  const items = a.db.vlogs.filter((v) => v.id && byId[v.id]).sort(byAtDesc);

  return (
    <div className="screen">
      <h1 className="h1">Riwayat</h1>
      <p className="sub">{items.length} pemeriksaan atas sertifikat Anda</p>
      {items.length ? (
        groupByDay(items).map((g) => (
          <section key={g.day}>
            <h2 className="section-h">{g.day}</h2>
            <ul className="list">
              {g.items.map((v, i) => (
                <li key={v.at + i}>
                  <div className="row" style={{ cursor: 'default' }}>
                    <span className="time">{fmtT(v.at)}</span>
                    <span className="main">
                      <span className="t1">{byId[v.id as string].type}</span>
                      <span className="t2">lewat {v.via}</span>
                    </span>
                    <Tag s={v.result} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <p className="empty">Belum ada yang memeriksa sertifikat Anda.</p>
      )}
    </div>
  );
}
