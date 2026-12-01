'use client';

import { ChangeEvent, FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { Field, Header, Icon, Steps } from '@/components/ui';
import type { Draft } from '@/lib/types';
import { EMAIL_RE, PROGRAMS, sha256 } from '@/lib/utils';

type Errors = Partial<Record<'name' | 'nim' | 'email' | 'grad' | 'file', string>>;

export default function IssueFormPage() {
  const a = useApp();
  const router = useRouter();
  const d = a.draft;
  const [er, setEr] = useState<Errors>({});
  const [hashing, setHashing] = useState(false);
  const set = (k: keyof Draft) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => a.setDraft({ ...d, [k]: e.target.value });

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) return setEr({ ...er, file: 'File harus PDF.' });
    if (f.size > 10 * 1024 * 1024) return setEr({ ...er, file: 'Ukuran maksimal 10 MB.' });
    setHashing(true);
    const h = await sha256(f);
    setHashing(false);
    a.setDraft((x) => ({ ...x, fileName: f.name, fileSize: f.size, hash: h }));
    setEr({ ...er, file: '' });
  };

  const next = (e: FormEvent) => {
    e.preventDefault();
    const x: Errors = {};
    if (!d.name.trim()) x.name = 'Isi nama penerima.';
    if (!/^\d{10}$/.test(d.nim)) x.nim = 'NIM harus 10 digit angka.';
    if (!EMAIL_RE.test(d.email)) x.email = 'Format email tidak valid.';
    if (!d.grad) x.grad = 'Pilih tanggal lulus.';
    if (!d.hash) x.file = 'Unggah PDF ijazah atau transkrip.';
    setEr(x);
    if (Object.keys(x).length) return;
    router.push('/issuer/issue/review');
  };

  return (
    <div className="screen">
      <Header title="Terbitkan" />
      {a.db.settings.paused ? <p className="banner">Penerbitan sedang dijeda oleh admin. Data tetap bisa diisi.</p> : null}
      <Steps at={0} />
      <form onSubmit={next} noValidate>
        <Field id="f-name" label="Nama penerima" err={er.name}>
          <input id="f-name" className="input" value={d.name} aria-invalid={!!er.name} onChange={set('name')} />
        </Field>
        <Field id="f-nim" label="NIM" err={er.nim}>
          <input id="f-nim" className="input mono" inputMode="numeric" maxLength={10} value={d.nim} aria-invalid={!!er.nim} onChange={set('nim')} />
        </Field>
        <Field id="f-email" label="Email penerima" err={er.email}>
          <input id="f-email" className="input" type="email" value={d.email} aria-invalid={!!er.email} onChange={set('email')} />
        </Field>
        <Field id="f-prog" label="Program studi">
          <select id="f-prog" className="select" value={d.program} onChange={set('program')}>
            {PROGRAMS.map((p) => <option key={p}>{p}</option>)}
          </select>
        </Field>
        <div className="field" role="radiogroup" aria-labelledby="f-type-l">
          <span className="label" id="f-type-l">Jenis dokumen</span>
          <div className="seg">
            {(['Ijazah', 'Transkrip'] as const).map((t) => (
              <button key={t} type="button" role="radio" aria-checked={d.type === t} onClick={() => a.setDraft({ ...d, type: t })}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <Field id="f-grad" label="Tanggal lulus" err={er.grad}>
          <input id="f-grad" className="input" type="date" value={d.grad} aria-invalid={!!er.grad} onChange={set('grad')} />
        </Field>
        <div className="field">
          <span className="label">Berkas PDF</span>
          {d.fileName ? (
            <div className="filebox">
              <span>{d.fileName}</span>
              <button type="button" className="icon-btn" aria-label="Hapus berkas" onClick={() => a.setDraft({ ...d, fileName: '', fileSize: 0, hash: '' })}>
                <Icon n="x" s={16} />
              </button>
            </div>
          ) : (
            <label className="drop">
              <input type="file" accept="application/pdf,.pdf" className="sr" onChange={pick} />
              <Icon n="upload" />
              <span>{hashing ? 'Menghitung hash…' : 'Pilih file PDF'}</span>
              <small>Maksimal 10 MB</small>
            </label>
          )}
          {er.file ? <p className="err-msg">{er.file}</p> : null}
        </div>
        <button type="submit" className="btn mt24" disabled={hashing}>Lanjut</button>
      </form>
    </div>
  );
}
