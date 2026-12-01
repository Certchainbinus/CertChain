'use client';

import { ChangeEvent, FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { Field, Header, Icon, Tabs } from '@/components/ui';
import { ID_RE, sha256, sleep } from '@/lib/utils';

export default function VerifyPage({ searchParams }: { searchParams: { tab?: string; q?: string } }) {
  const a = useApp();
  const router = useRouter();
  const [tab, setTab] = useState(searchParams?.tab === 'pdf' ? 'pdf' : 'id');
  const [id, setId] = useState(searchParams?.q || '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const submitId = async (e: FormEvent) => {
    e.preventDefault();
    const v = id.trim().toUpperCase();
    if (!ID_RE.test(v)) return setErr('Format ID tidak valid. Contoh: CERT-2026-001.');
    setErr('');
    setBusy(true);
    await sleep(600);
    a.verifyId(v, 'ID');
  };

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    setErr('');
    if (!f) return;
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) return setErr('Pilih file PDF.');
    setFile(f);
  };

  const submitPdf = async () => {
    if (!file) return setErr('Pilih file PDF dulu.');
    setBusy(true);
    const h = await sha256(file);
    await sleep(400);
    a.verifyHash(h, 'PDF');
  };

  return (
    <div className="screen">
      <Header title="Verifikasi sertifikat" />
      <Tabs
        label="Metode"
        items={[['id', 'ID'], ['pdf', 'PDF'], ['qr', 'QR']]}
        value={tab}
        onChange={(k) => {
          setErr('');
          if (k === 'qr') router.push('/scan');
          else setTab(k);
        }}
      />
      {tab === 'id' ? (
        <form onSubmit={submitId} noValidate>
          <Field id="vid" label="ID sertifikat" err={err}>
            <input
              id="vid"
              className="input mono"
              placeholder="CERT-2026-001"
              autoCapitalize="characters"
              autoComplete="off"
              value={id}
              aria-invalid={!!err}
              aria-describedby={err ? 'vid-e' : undefined}
              onChange={(e) => setId(e.target.value)}
            />
          </Field>
          {busy ? (
            <div className="pending" aria-live="polite"><span className="spinner" />Memeriksa blockchain…</div>
          ) : (
            <button type="submit" className="btn mt20">Verifikasi</button>
          )}
        </form>
      ) : (
        <div>
          <div className="field">
            <label className="drop">
              <input type="file" accept="application/pdf,.pdf" className="sr" onChange={pick} />
              <Icon n="upload" />
              <span>{file ? file.name : 'Pilih file PDF'}</span>
              <small>File hanya dipakai untuk menghitung hash dan tidak disimpan.</small>
            </label>
          </div>
          {err ? <p className="err-msg" role="alert">{err}</p> : null}
          {busy ? (
            <div className="pending" aria-live="polite"><span className="spinner" />Menghitung hash dan memeriksa…</div>
          ) : (
            <button type="button" className="btn mt20" onClick={submitPdf}>Verifikasi dokumen</button>
          )}
        </div>
      )}
    </div>
  );
}
