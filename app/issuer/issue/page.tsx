'use client';

import { ChangeEvent, FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { DropZone, Field, Header, Icon, PdfPreview, PickedFile, Steps, fmtSize, nimFromName } from '@/components/ui';
import type { Draft } from '@/lib/types';
import { EMAIL_RE, PROGRAMS } from '@/lib/utils';

type Errors = Partial<Record<'name' | 'nim' | 'email' | 'grad' | 'file', string>>;

export default function IssueFormPage() {
  const a = useApp();
  const router = useRouter();
  const d = a.draft;
  const [er, setEr] = useState<Errors>({});
  const [nimNote, setNimNote] = useState(false);
  // Tanggal hari ini (waktu lokal) dalam format YYYY-MM-DD, batas atas tanggal lulus.
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const set = (k: keyof Draft) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => a.setDraft({ ...d, [k]: e.target.value });

  const take = (f: PickedFile) => {
    const nim = nimFromName(f.name);
    if (d.fileUrl) URL.revokeObjectURL(d.fileUrl);
    a.setDraft((x) => ({ ...x, fileName: f.name, fileSize: f.size, hash: f.hash, fileUrl: f.url, converted: f.converted, nim: x.nim || nim }));
    setNimNote(!d.nim && !!nim);
    setEr({ ...er, file: '' });
  };

  const clearFile = () => {
    if (d.fileUrl) URL.revokeObjectURL(d.fileUrl);
    a.setDraft({ ...d, fileName: '', fileSize: 0, hash: '', fileUrl: undefined, converted: false });
    setNimNote(false);
  };

  const next = (e: FormEvent) => {
    e.preventDefault();
    const x: Errors = {};
    if (!d.name.trim()) x.name = 'Isi nama penerima.';
    if (!/^\d{10}$/.test(d.nim)) x.nim = 'NIM harus 10 digit angka.';
    if (!EMAIL_RE.test(d.email)) x.email = 'Format email tidak valid.';
    if (!d.grad) x.grad = 'Pilih tanggal lulus.';
    else if (d.grad > today) x.grad = 'Tanggal lulus tidak boleh setelah hari ini.';
    if (!d.hash) x.file = 'Unggah PDF atau foto ijazah/transkrip.';
    setEr(x);
    if (Object.keys(x).length) return;
    router.push('/issuer/issue/review');
  };

  return (
    <div className="screen">
      <Header title="Terbitkan sertifikat" />
      {a.db.settings.paused ? <p className="banner">Penerbitan sedang dijeda oleh admin. Data tetap bisa diisi.</p> : null}
      <Steps at={0} />
      <form onSubmit={next} noValidate className="issue-grid">
        <section className="issue-file" aria-label="Berkas PDF">
          <span className="label">Berkas ijazah atau transkrip</span>
          {d.fileName ? (
            <>
              <div className="filebox">
                <Icon n="file" s={18} />
                <span>
                  {d.fileName}
                  <small className="t2">{fmtSize(d.fileSize)}, hash {d.hash.slice(0, 10)}…</small>
                </span>
                <button type="button" className="icon-btn" aria-label="Hapus berkas" onClick={clearFile}>
                  <Icon n="x" s={16} />
                </button>
              </div>
              {d.converted ? (
                <p className="note">
                  Foto sudah diubah menjadi PDF. File PDF inilah yang dicatat di blockchain, jadi file ini yang nanti diberikan ke lulusan.{' '}
                  <a href={d.fileUrl} download={d.fileName} className="txt-link">Unduh PDF</a>
                </p>
              ) : null}
              <PdfPreview url={d.fileUrl} title={`Pratinjau ${d.fileName}`} />
            </>
          ) : (
            <DropZone
              big
              images
              title="Unggah PDF atau foto ijazah"
              hint="PDF, JPG, atau PNG, maksimal 10 MB. Foto atau hasil scan otomatis diubah menjadi PDF."
              onFile={take}
              onError={(m) => setEr({ ...er, file: m })}
            />
          )}
          {er.file ? <p className="err-msg">{er.file}</p> : null}
        </section>

        <section className="issue-fields" aria-label="Data penerima">
          {d.carried ? <p className="note">Program studi, jenis dokumen, dan tanggal lulus diisi dari penerbitan sebelumnya.</p> : null}
          <Field id="f-name" label="Nama penerima" err={er.name}>
            <input id="f-name" className="input" value={d.name} aria-invalid={!!er.name} onChange={set('name')} />
          </Field>
          <div className="pair">
            <Field id="f-nim" label="NIM" err={er.nim}>
              <input id="f-nim" className="input mono" inputMode="numeric" maxLength={10} value={d.nim} aria-invalid={!!er.nim} onChange={set('nim')} />
            </Field>
            <Field id="f-grad" label="Tanggal lulus" err={er.grad}>
              <input id="f-grad" className="input" type="date" max={today} value={d.grad} aria-invalid={!!er.grad} onChange={set('grad')} />
            </Field>
          </div>
          {nimNote ? <p className="meta">NIM diisi dari nama file. Periksa kembali sebelum lanjut.</p> : null}
          <Field id="f-email" label="Email penerima" err={er.email}>
            <input id="f-email" className="input" type="email" value={d.email} aria-invalid={!!er.email} onChange={set('email')} />
          </Field>
          <div className="pair">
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
          </div>
          <button type="submit" className="btn mt24">Lanjut ke tinjau</button>
        </section>
      </form>
    </div>
  );
}
