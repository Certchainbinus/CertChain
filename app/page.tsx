'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { Field, Icon, Tabs } from '@/components/ui';
import { ADMIN_WALLET, ID_RE, ISSUER_WALLET, homeFor, sha256Text, sleep } from '@/lib/utils';
import { chainReady, connectWallet, friendly, getOwner, hasWallet, isIssuer } from '@/lib/chain';
import { ApiError, api, backend } from '@/lib/api';

const MAX_TRY = 5;
const LOCK_MS = 30_000;

export default function LoginPage() {
  const a = useApp();
  const router = useRouter();
  const [tab, setTab] = useState('lulusan');
  const [email, setEmail] = useState('rina.maharani@email.example');
  const [pw, setPw] = useState('demo1234');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [werr, setWerr] = useState('');
  const [qid, setQid] = useState('');
  const [qerr, setQerr] = useState('');
  const [fails, setFails] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);

  const quick = (e: FormEvent) => {
    e.preventDefault();
    const v = qid.trim().toUpperCase();
    if (!ID_RE.test(v)) return setQerr('Format ID tidak valid. Contoh: CERT-2026-001.');
    setQerr('');
    a.verifyId(v, 'ID');
  };

  useEffect(() => {
    // Kalau sudah masuk, langsung ke beranda sesuai peran.
    const t = setTimeout(() => {
      const s = a.dbRef.current?.session;
      if (s) router.replace(homeFor(s));
    }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Akun demo dicek di browser. Akun lulusan asli (dibuat saat sertifikatnya terbit) dicek ke server.
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    const wait = Math.ceil((lockUntil - Date.now()) / 1000);
    if (wait > 0) return setErr(`Terlalu banyak percobaan. Coba lagi dalam ${wait} detik.`);
    if (!email.trim() || !pw) return setErr('Isi email dan kata sandi.');
    const u = a.db.users.find((x) => x.role === 'Holder' && !!x.pwHash && x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u && (await backend()).db) {
      setBusy('holder');
      try {
        const r = await api<{ email: string; name: string }>('/api/auth/login', { body: { email: email.trim(), password: pw } });
        setFails(0);
        return a.login({ role: 'holder', email: r.email, name: r.name, api: true });
      } catch (e2) {
        return setErr(e2 instanceof ApiError ? e2.message : 'Server tidak bisa dihubungi. Coba lagi.');
      } finally {
        setBusy(null);
      }
    }
    const ok = !!u && !!u.pwHash && (await sha256Text(pw)) === u.pwHash;
    if (!u || !ok) {
      const n = fails + 1;
      if (n >= MAX_TRY) {
        setFails(0);
        setLockUntil(Date.now() + LOCK_MS);
        return setErr(`Terlalu banyak percobaan. Coba lagi dalam ${LOCK_MS / 1000} detik.`);
      }
      setFails(n);
      return setErr('Email atau kata sandi salah.');
    }
    if (u.status !== 'aktif') return setErr('Akun ini ditangguhkan. Hubungi bagian akademik kampus.');
    setFails(0);
    a.login({ role: 'holder', email: u.email, name: u.name });
  };

  // Mode Sepolia: MetaMask asli, lalu cek isIssuer(address) ke kontrak.
  const connectReal = async () => {
    setWerr('');
    if (!hasWallet()) return setWerr('MetaMask belum terpasang di browser ini. Pasang dari metamask.io, lalu muat ulang halaman.');
    setBusy('sepolia');
    try {
      const addr = await connectWallet();
      if (!(await isIssuer(addr))) return setWerr('Wallet ini belum terdaftar sebagai penerbit di kontrak. Minta admin kontrak menambahkannya dengan addIssuer.');
      const inst = a.dbRef.current?.institutions.find((i) => i.wallet === ISSUER_WALLET);
      a.login({ role: 'issuer', wallet: addr, name: inst?.name ?? 'Universitas Nusantara Raya', chain: true });
    } catch (e) {
      setWerr((e as { code?: number }).code === 4001 ? 'Permintaan koneksi ditolak di MetaMask.' : friendly(e).replace(' Tidak ada perubahan tersimpan.', ''));
    } finally {
      setBusy(null);
    }
  };

  // Admin asli: wallet harus sama dengan owner() kontrak.
  const connectAdminReal = async () => {
    if (!hasWallet()) return a.toast('MetaMask belum terpasang di browser ini. Pakai Admin demo untuk mencoba.');
    setBusy('admin-real');
    try {
      const addr = await connectWallet();
      if ((await getOwner()).toLowerCase() !== addr.toLowerCase()) return a.toast('Wallet ini bukan pemilik kontrak. Pakai Admin demo untuk mencoba.');
      a.login({ role: 'admin', wallet: addr, name: 'Admin CertChain', chain: true });
    } catch (e) {
      a.toast((e as { code?: number }).code === 4001 ? 'Permintaan koneksi ditolak di MetaMask.' : friendly(e).replace(' Tidak ada perubahan tersimpan.', ''));
    } finally {
      setBusy(null);
    }
  };

  // Mode demo: wallet disimulasikan.
  const connect = async (w: string, role: 'issuer' | 'admin') => {
    setWerr('');
    setBusy(w);
    await sleep(900);
    setBusy(null);
    if (role === 'admin') return a.login({ role: 'admin', wallet: ADMIN_WALLET, name: 'Admin CertChain' });
    const inst = a.dbRef.current?.institutions.find((i) => i.wallet === ISSUER_WALLET);
    if (!inst || inst.status !== 'aktif') return setWerr('Wallet ini belum terdaftar sebagai penerbit.');
    a.login({ role: 'issuer', wallet: ISSUER_WALLET, name: inst.name });
  };

  return (
    <div className="screen login">
      <div className="login-grid">
      <section className="login-hero d-only" aria-label="Verifikasi tanpa akun">
        <p className="eyebrow">Untuk HRD dan perusahaan</p>
        <h2 className="hero-t serif">Verifikasi ijazah dan transkrip tanpa menunggu kampus.</h2>
        <p className="hero-d">Kampus mencatat hash dokumen di blockchain. Cukup ketik ID sertifikat, pindai QR, atau unggah PDF dari pelamar.</p>
        <form className="quick" onSubmit={quick} noValidate>
          <label className="sr" htmlFor="qid">ID sertifikat</label>
          <input id="qid" className="input mono" placeholder="CERT-2026-001" autoComplete="off" value={qid} aria-invalid={!!qerr} onChange={(e) => setQid(e.target.value)} />
          <button type="submit" className="btn sm">Verifikasi</button>
        </form>
        {qerr ? <p className="err-msg" role="alert">{qerr}</p> : null}
        <p className="quick-alt">
          <Link href="/scan" className="link">Pindai QR</Link>
          <Link href="/verify?tab=pdf" className="link">Unggah PDF</Link>
          <Link href="/info" className="link">Cara kerja</Link>
        </p>
      </section>
      <div className="login-card">
      <div className="brand m-only">
        <i aria-hidden="true" />
        <span>CertChain</span>
      </div>
      <h1 className="h1 big">Masuk</h1>
      <Tabs label="Jenis akun" items={[['lulusan', 'Lulusan'], ['kampus', 'Kampus']]} value={tab} onChange={setTab} />

      {tab === 'lulusan' ? (
        <form onSubmit={submit} noValidate>
          <Field id="em" label="Email">
            <input id="em" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <div className="field">
            <div className="label-row">
              <label className="label" htmlFor="pw">Kata sandi</label>
              <button type="button" className="link accent" onClick={() => a.toast('Tautan atur ulang kata sandi dikirim ke email Anda.')}>
                Lupa?
              </button>
            </div>
            <input id="pw" className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          </div>
          {err ? <p className="err-msg" role="alert">{err}</p> : null}
          <button type="submit" className="btn mt24" disabled={busy === 'holder'}>{busy === 'holder' ? 'Memeriksa…' : 'Masuk'}</button>
        </form>
      ) : (
        <div>
          {werr ? <p className="err-msg mt20" role="alert" style={{ marginBottom: 8 }}>{werr}</p> : null}
          {chainReady() ? (
            <>
              <p className="label mt20">Blockchain Sepolia</p>
              <ul className="list top">
                <li>
                  <button type="button" className="row" disabled={!!busy} onClick={connectReal}>
                    <span className="main">
                      <span className="t1">MetaMask</span>
                      <span className="t2">Transaksi asli di jaringan Sepolia</span>
                    </span>
                    {busy === 'sepolia' ? (
                      <span className="busy" aria-live="polite"><span className="spinner" />Menghubungkan</span>
                    ) : (
                      <span className="chev"><Icon n="chev" s={16} /></span>
                    )}
                  </button>
                </li>
              </ul>
            </>
          ) : null}
          <p className="label mt20">Mode demo</p>
          <ul className="list top">
            <li>
              <button type="button" className="row" disabled={!!busy} onClick={() => connect('demo', 'issuer')}>
                <span className="main">
                  <span className="t1">Coba sebagai kampus contoh</span>
                  <span className="t2">Tanpa wallet, transaksi hanya disimulasikan di browser</span>
                </span>
                {busy === 'demo' ? (
                  <span className="busy" aria-live="polite"><span className="spinner" />Menyiapkan</span>
                ) : (
                  <span className="chev"><Icon n="chev" s={16} /></span>
                )}
              </button>
            </li>
          </ul>
        </div>
      )}

      <div className="m-only">
        <div className="divider">atau verifikasi tanpa akun</div>
        <Link href="/scan" className="btn sec mt16"><Icon n="scan" s={20} />Pindai QR sertifikat</Link>
        <Link href="/verify" className="link block">Cek dengan ID sertifikat</Link>
      </div>
      <div className="foot-links">
        <Link href="/info" className="link quiet">Cara kerja</Link>
        <Link href="/register" className="link quiet">Daftarkan institusi</Link>
        {chainReady() ? (
          <button type="button" className="link quiet" disabled={!!busy} onClick={connectAdminReal}>
            {busy === 'admin-real' ? 'Menghubungkan…' : 'Masuk admin'}
          </button>
        ) : null}
        <button type="button" className="link quiet" disabled={!!busy} onClick={() => connect('admin', 'admin')}>
          {busy === 'admin' ? 'Menyiapkan…' : chainReady() ? 'Admin demo' : 'Masuk admin'}
        </button>
      </div>
      </div>
      </div>
    </div>
  );
}
