'use client';

import { ChangeEvent, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { Icon } from '@/components/ui';

export default function ScanPage() {
  const a = useApp();
  const router = useRouter();
  const vRef = useRef<HTMLVideoElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const done = useRef(false);
  const lastBad = useRef(0);
  const handler = useRef<(t: string) => boolean>(() => false);
  const [cam, setCam] = useState<'starting' | 'on' | 'off'>('starting');

  handler.current = (text: string) => {
    if (done.current) return true;
    const m = String(text).toUpperCase().match(/CERT-\d{4}-\d{3}/);
    if (!m) {
      if (Date.now() - lastBad.current > 3000) {
        lastBad.current = Date.now();
        a.toast('Kode QR ini bukan sertifikat CertChain.');
      }
      return false;
    }
    done.current = true;
    a.verifyId(m[0], 'QR', true);
    return true;
  };

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let alive = true;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (!alive) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const v = vRef.current as HTMLVideoElement;
        v.srcObject = stream;
        await v.play();
        setCam('on');
        const c = cRef.current as HTMLCanvasElement;
        const g = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
        const tick = () => {
          if (!alive) return;
          if (v.readyState >= 2 && v.videoWidth > 0) {
            const w = Math.min(640, v.videoWidth);
            const h = Math.round((v.videoHeight * w) / v.videoWidth);
            c.width = w;
            c.height = h;
            g.drawImage(v, 0, 0, w, h);
            const r = jsQR(g.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
            if (r?.data && handler.current(r.data)) return;
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        if (alive) setCam('off');
      }
    })();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const fromImage = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 1000 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s);
        c.height = Math.round(img.height * s);
        const g = c.getContext('2d') as CanvasRenderingContext2D;
        g.drawImage(img, 0, 0, c.width, c.height);
        const r = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
        if (!r) a.toast('Tidak ada kode QR yang terbaca di gambar ini.');
        else handler.current(r.data);
      };
      img.onerror = () => a.toast('Gambar tidak bisa dibuka.');
      img.src = fr.result as string;
    };
    fr.readAsDataURL(f);
  };

  const msg =
    cam === 'off' ? 'Kamera tidak bisa dibuka. Pilih gambar QR atau ketik ID.' : cam === 'starting' ? 'Membuka kamera…' : 'Arahkan kamera ke kode QR';

  return (
    <div className="screen flush">
      <div className="cam">
        <video ref={vRef} muted playsInline aria-hidden="true" />
        <canvas ref={cRef} hidden />
        {cam !== 'off' ? (
          <div className="finder" aria-hidden="true">
            <i className="a" /><i className="b" /><i className="c" /><i className="d" />
            {cam === 'on' ? <span className="scanline" /> : null}
          </div>
        ) : null}
        <div className="cam-top">
          <button type="button" className="icon-btn" aria-label="Tutup pemindai" onClick={a.goBack}><Icon n="x" /></button>
          <h1 style={{ margin: 0, fontSize: 16 }}>Pindai QR</h1>
          <span style={{ width: 44 }} />
        </div>
        <p className="cam-msg" aria-live="polite">{msg}</p>
      </div>
      <ul className="list pad">
        <li>
          <button type="button" className="row" onClick={() => router.push('/verify')}>
            <span className="main t1">Ketik ID sertifikat</span><span className="chev"><Icon n="chev" s={16} /></span>
          </button>
        </li>
        <li>
          <button type="button" className="row" onClick={() => router.push('/verify?tab=pdf')}>
            <span className="main t1">Unggah PDF</span><span className="chev"><Icon n="chev" s={16} /></span>
          </button>
        </li>
        <li>
          <label className="row">
            <input type="file" accept="image/*" className="sr" onChange={fromImage} />
            <span className="main t1">Pilih gambar QR dari galeri</span><span className="chev"><Icon n="chev" s={16} /></span>
          </label>
        </li>
        <li>
          <button type="button" className="row" onClick={() => { done.current = true; a.verifyId('CERT-2026-001', 'QR', true); }}>
            <span className="main"><span className="t1">Contoh sertifikat</span><span className="t2 mono">CERT-2026-001</span></span>
            <span className="chev"><Icon n="chev" s={16} /></span>
          </button>
        </li>
      </ul>
    </div>
  );
}
