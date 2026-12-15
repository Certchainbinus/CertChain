'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { DropZone, Field, Header, Icon, PickedFile, Tabs, fmtSize } from '@/components/ui';
import { ID_RE, sleep } from '@/lib/utils';

export default function VerifyPage({ searchParams }: { searchParams: { tab?: string; q?: string } }) {
  const a = useApp();
  const router = useRouter();
  const [tab, setTab] = useState(searchParams?.tab === 'pdf' ? 'pdf' : 'id');
  const [id, setId] = useState(searchParams?.q || '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<PickedFile | null>(null);

  // Halaman ini dirender statis, jadi searchParams dari props kosong di Vercel. Parameter dibaca langsung dari URL.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get('tab') === 'pdf') setTab('pdf');
    const q = p.get('q');
    if (q) setId(q);
  }, []);

  const submitId = async (e: FormEvent) => {
    e.preventDefault();
    const v = id.trim().toUpperCase();
    if (!ID_RE.test(v)) return setErr('Format ID tidak valid. Contoh: CERT-2026-001.');
    setErr('');
    setBusy(true);
    await sleep(600);
    a.verifyId(v, 'ID');
  };

  const submitPdf = async () => {
    if (!file) return setErr('Pilih file PDF dulu.');
    setBusy(true);
    await sleep(400);
    URL.revokeObjectURL(file.url);
    a.verifyHash(file.hash, 'PDF');
  };

  return (
    <div className="screen narrow">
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
            {file ? (
              <div className="filebox">
                <Icon n="file" s={18} />
                <span>
                  {file.name}
                  <small className="t2">{fmtSize(file.size)}</small>
                </span>
                <button type="button" className="icon-btn" aria-label="Hapus berkas" onClick={() => setFile(null)}>
                  <Icon n="x" s={16} />
                </button>
              </div>
            ) : (
              <DropZone
                title="Pilih PDF dari pelamar"
                hint="Gunakan file PDF asli dari kampus. Hasil scan ulang ijazah kertas tidak akan cocok. File hanya dipakai untuk menghitung hash dan tidak disimpan."
                onFile={(f) => { setErr(''); setFile(f); }}
                onError={setErr}
              />
            )}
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
