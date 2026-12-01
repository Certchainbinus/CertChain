'use client';

import { useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Tabs, Tag } from '@/components/ui';
import type { User } from '@/lib/types';

export default function UsersPage() {
  const a = useApp();
  const [f, setF] = useState('semua');
  const [q, setQ] = useState('');
  const t = q.trim().toLowerCase();
  const users = a.db.users.filter(
    (u) => (f === 'semua' || u.role.toLowerCase() === f) && (!t || u.name.toLowerCase().includes(t) || u.email.toLowerCase().includes(t))
  );

  const toggle = (u: User) => {
    const to = u.status === 'aktif' ? 'ditangguhkan' : 'aktif';
    a.update((d) => {
      d.users.find((x) => x.email === u.email && x.role === u.role)!.status = to;
      return d;
    });
    a.toast(`${u.name} ${to === 'aktif' ? 'diaktifkan' : 'ditangguhkan'}.`);
  };

  return (
    <div className="screen">
      <h1 className="h1">Pengguna</h1>
      <div className="toolbar">
        <div className="field search">
          <label className="sr" htmlFor="uq">Cari pengguna</label>
          <input id="uq" className="input" type="search" placeholder="Nama atau email" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Tabs label="Peran" items={[['semua', 'Semua'], ['issuer', 'Issuer'], ['holder', 'Holder'], ['admin', 'Admin']]} value={f} onChange={setF} />
      </div>
      {users.length ? (
        <>
        <table className="tbl d-only">
          <thead>
            <tr><th>Nama</th><th>Email</th><th>Peran</th><th className="opt">Organisasi</th><th>Status</th><th aria-label="Aksi" /></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.email + u.role}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td className="opt">{u.org}</td>
                <td><Tag s={u.status} /></td>
                <td className="tbl-act">
                  {u.role !== 'Admin' ? (
                    <button type="button" className="btn sec sm" onClick={() => toggle(u)}>{u.status === 'aktif' ? 'Tangguhkan' : 'Aktifkan'}</button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="list m-only">
          {users.map((u) => (
            <li key={u.email + u.role}>
              <div className="row" style={{ cursor: 'default' }}>
                <span className="main">
                  <span className="t1">{u.name}</span>
                  <span className="t2">{u.role}, {u.org}</span>
                </span>
                <Tag s={u.status} />
                {u.role !== 'Admin' ? (
                  <button type="button" className="btn sec sm" style={{ minHeight: 36, padding: '0 10px' }} onClick={() => toggle(u)}>
                    {u.status === 'aktif' ? 'Tangguhkan' : 'Aktifkan'}
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        </>
      ) : (
        <p className="empty">Tidak ada pengguna yang cocok.</p>
      )}
    </div>
  );
}
