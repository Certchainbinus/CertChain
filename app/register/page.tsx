'use client';

import { ChangeEvent, FormEvent, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { DropZone, Field, Header, Icon } from '@/components/ui';
import { EMAIL_RE, WALLET_RE } from '@/lib/utils';

type Form = { name: string; code: string; email: string; wallet: string; sk: string };

export default function RegisterPage() {
  const a = useApp();
  const [f, setF] = useState<Form>({ name: '', code: '', email: '', wallet: '', sk: '' });
  const [er, setEr] = useState<Partial<Form>>({});
  const set = (k: keyof Form) => (e: ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const x: Partial<Form> = {};
    if (!f.name.trim()) x.name = 'Isi nama institusi.';
    if (!f.code.trim()) x.code = 'Isi kode perguruan tinggi.';
    if (!EMAIL_RE.test(f.email)) x.email = 'Format email tidak valid.';
    if (!WALLET_RE.test(f.wallet.trim())) x.wallet = 'Alamat wallet harus 0x diikuti 40 karakter heksadesimal.';
    if (!f.sk) x.sk = 'Unggah SK pendirian dalam PDF.';
    setEr(x);
    if (Object.keys(x).length) return;
    a.update((d) => {
      d.institutions.push({
        id: `i${Date.now()}`,
        name: f.name.trim(),
        code: f.code.trim(),
        email: f.email.trim(),
        wallet: f.wallet.trim(),
        status: 'menunggu',
        submittedAt: new Date().toISOString()
      });
      return d;
    });
    a.toast('Pengajuan terkirim. Admin akan meninjau institusi Anda.');
    a.goBack();
  };

  return (
    <div className="screen narrow">
      <Header title="Daftarkan institusi" />
      <form onSubmit={submit} noValidate>
        <Field id="r-name" label="Nama institusi" err={er.name}>
          <input id="r-name" className="input" value={f.name} aria-invalid={!!er.name} onChange={set('name')} />
        </Field>
        <Field id="r-code" label="Kode perguruan tinggi" err={er.code}>
          <input id="r-code" className="input" value={f.code} aria-invalid={!!er.code} onChange={set('code')} />
        </Field>
        <Field id="r-email" label="Email kontak" err={er.email}>
          <input id="r-email" className="input" type="email" autoComplete="email" value={f.email} aria-invalid={!!er.email} onChange={set('email')} />
        </Field>
        <Field id="r-wallet" label="Alamat wallet penerbit" err={er.wallet}>
          <input id="r-wallet" className="input mono" placeholder="0x…" autoComplete="off" value={f.wallet} aria-invalid={!!er.wallet} onChange={set('wallet')} />
        </Field>
        <div className="field">
          <span className="label">SK pendirian (PDF)</span>
          {f.sk ? (
            <div className="filebox">
              <Icon n="file" s={18} />
              <span>{f.sk}</span>
              <button type="button" className="icon-btn" aria-label="Hapus berkas" onClick={() => setF({ ...f, sk: '' })}>
                <Icon n="x" s={16} />
              </button>
            </div>
          ) : (
            <DropZone hash={false} onFile={(x) => { URL.revokeObjectURL(x.url); setF({ ...f, sk: x.name }); }} onError={(m) => setEr({ ...er, sk: m })} />
          )}
          {er.sk ? <p className="err-msg">{er.sk}</p> : null}
        </div>
        <button type="submit" className="btn mt24">Kirim pengajuan</button>
      </form>
    </div>
  );
}
