'use client';

import { ChangeEvent, DragEvent, ReactNode, useEffect, useState } from 'react';
import { sha256 } from '@/lib/utils';
import { imageToPdf } from '@/lib/pdf';
import QRCode from 'qrcode';
import { useApp } from './AppProvider';

const PATHS: Record<string, string> = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  building: '<path d="M3 21h18"/><path d="M5 21V10l7-5 7 5v11"/><path d="M9 21v-6h6v6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 2.9-6 6.5-6s6.5 2.5 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20c0-2.8-1.6-5-4-5.7"/>',
  chain: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><path d="M11 7h3a3 3 0 0 1 3 3v3"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  qr: '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zM18 18h2v2h-2z"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><rect x="8" y="8" width="3" height="3"/><rect x="13" y="8" width="3" height="3"/><rect x="8" y="13" width="3" height="3"/><rect x="13" y="13" width="3" height="3"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  alert: '<path d="M12 4L3 20h18L12 4z"/><path d="M12 10v4M12 17h.01"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'
};

export function Icon({ n, s = 22 }: { n: string; s?: number }) {
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: PATHS[n] || '' }}
    />
  );
}

export const TAGS: Record<string, [string, string]> = {
  valid: ['Valid', 'ok'],
  dicabut: ['Dicabut', 'warn'],
  tidak: ['Tidak ditemukan', 'bad'],
  aktif: ['Aktif', 'ok'],
  nonaktif: ['Nonaktif', 'warn'],
  menunggu: ['Menunggu', 'info'],
  ditangguhkan: ['Ditangguhkan', 'warn'],
  terbit: ['Terbit', 'ok'],
  cabut: ['Dicabut', 'warn'],
  gagal: ['Gagal', 'bad'],
  setuju: ['Disetujui', 'info'],
  nonaktifkan: ['Dinonaktifkan', 'warn'],
  jeda: ['Pengaturan', 'info']
};

export function Tag({ s }: { s: string }) {
  const t = TAGS[s] || [s, 'info'];
  return <span className={`tag ${t[1]}`}>{t[0]}</span>;
}

export type Row = [string, ReactNode, boolean?] | null | false;

export function DL({ rows }: { rows: Row[] }) {
  return (
    <dl className="dl">
      {rows.filter(Boolean).map((r) => {
        const [k, v, mono] = r as [string, ReactNode, boolean?];
        return (
          <div key={k}>
            <dt>{k}</dt>
            <dd className={mono ? 'mono' : ''}>{v}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function Header({ title }: { title: string }) {
  const a = useApp();
  return (
    <div className="hdr">
      <button type="button" className="icon-btn" aria-label="Kembali" onClick={a.goBack}>
        <Icon n="back" />
      </button>
      <h1 className="h2t">{title}</h1>
    </div>
  );
}

export function Tabs({
  items,
  value,
  onChange,
  label
}: {
  items: [string, string][];
  value: string;
  onChange: (k: string) => void;
  label: string;
}) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map(([k, l]) => (
        <button key={k} type="button" role="tab" className="tab" aria-selected={value === k} onClick={() => onChange(k)}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function Field({ id, label, err, children }: { id: string; label: string; err?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {children}
      {err ? (
        <p className="err-msg" id={`${id}-e`}>
          {err}
        </p>
      ) : null}
    </div>
  );
}

export function Steps({ at }: { at: number }) {
  const steps = ['Isi data', 'Tinjau', 'Tanda tangan'];
  return (
    <ol className="steps" aria-label="Langkah penerbitan">
      {steps.map((t, i) => (
        <li key={t} className={i < at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}>
          {t}
        </li>
      ))}
    </ol>
  );
}

export function verifyUrl(id: string) {
  if (typeof window === 'undefined') return `/v/${id}`;
  return `${window.location.origin}/v/${id}`;
}

export function QrImg({ text, size }: { text: string; size: number }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(text, { margin: 2, width: size * 2, errorCorrectionLevel: 'M', color: { dark: '#1D1B20', light: '#FFFFFF' } })
      .then((u) => alive && setSrc(u))
      .catch(() => alive && setSrc(null));
    return () => {
      alive = false;
    };
  }, [text, size]);
  if (!src) return <div className="qr-ph" style={{ width: size, height: size }} aria-hidden="true" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="qr" src={src} width={size} height={size} alt={`Kode QR ${text}`} />;
}

export interface PickedFile {
  file: File;
  name: string;
  size: number;
  hash: string;
  url: string;
  converted: boolean; // true jika asalnya foto dan sudah diubah menjadi PDF
}

const MAX_PDF = 10 * 1024 * 1024;

// Area unggah PDF: bisa diklik atau file diseret ke dalamnya. Hash SHA-256 dihitung di browser.
export function DropZone({
  onFile,
  onError,
  title = 'Pilih file PDF',
  hint = 'Maksimal 10 MB',
  big = false,
  hash = true,
  images = false
}: {
  onFile: (f: PickedFile) => void;
  onError?: (msg: string) => void;
  title?: string;
  hint?: string;
  big?: boolean;
  hash?: boolean;
  images?: boolean; // terima juga foto/scan JPG atau PNG, lalu ubah menjadi PDF
}) {
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);

  const [step, setStep] = useState('');

  const take = async (f?: File | null) => {
    if (!f) return;
    const isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
    const isImg = /^image\/(jpeg|png)$/.test(f.type) || /\.(jpe?g|png)$/i.test(f.name);
    if (!isPdf && !(images && isImg)) return onError?.(images ? 'File harus PDF, JPG, atau PNG.' : 'File harus PDF.');
    if (f.size > MAX_PDF) return onError?.('Ukuran maksimal 10 MB.');
    // Ekstensi .pdf saja tidak cukup: file PDF asli selalu diawali tanda "%PDF-".
    if (isPdf) {
      const head = new Uint8Array(await f.slice(0, 5).arrayBuffer());
      if (String.fromCharCode(...head) !== '%PDF-') return onError?.('File ini bukan PDF yang valid. Pilih file PDF asli.');
    }
    setBusy(true);
    let out = f;
    if (!isPdf) {
      setStep('Mengubah foto menjadi PDF…');
      try {
        const blob = await imageToPdf(f);
        out = new File([blob], f.name.replace(/\.(jpe?g|png)$/i, '') + '.pdf', { type: 'application/pdf' });
      } catch {
        setBusy(false);
        setStep('');
        return onError?.('Foto tidak bisa diubah menjadi PDF. Coba file lain.');
      }
    }
    setStep('Menghitung hash…');
    const h = hash ? await sha256(out) : '';
    setBusy(false);
    setStep('');
    onFile({ file: out, name: out.name, size: out.size, hash: h, url: URL.createObjectURL(out), converted: !isPdf });
  };

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    take(f);
  };

  const drop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files?.[0]);
  };

  return (
    <label
      className={`drop${big ? ' big' : ''}${over ? ' over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!over) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <input type="file" accept={images ? 'application/pdf,.pdf,image/jpeg,image/png,.jpg,.jpeg,.png' : 'application/pdf,.pdf'} className="sr" onChange={pick} />
      <Icon n="upload" s={big ? 30 : 22} />
      <span>{busy ? step || 'Memproses…' : over ? 'Lepaskan file di sini' : title}</span>
      <small>
        <span className="d-only-i">Klik untuk memilih atau seret file ke sini. </span>
        {hint}
      </small>
    </label>
  );
}

export const fmtSize = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

// Pratinjau PDF hanya di layar lebar. Browser HP sering tidak bisa menampilkan PDF di dalam halaman.
export function PdfPreview({ url, title }: { url?: string; title: string }) {
  if (!url) return null;
  return <iframe className="pdfprev d-only" src={`${url}#toolbar=0&navpanes=0`} title={title} />;
}

// Ambil NIM 10 digit dari nama file, misalnya "2201234567_ijazah.pdf".
export const nimFromName = (name: string) => (name.match(/(?:^|\D)(\d{10})(?:\D|$)/) || [])[1] || '';
