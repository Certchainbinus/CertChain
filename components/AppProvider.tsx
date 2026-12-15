'use client';

import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { Certificate, DB, Draft, Session } from '@/lib/types';
import { emptyDraft, load, pushTx, save, seed } from '@/lib/store';
import { clone, homeFor } from '@/lib/utils';
import { chainReady, findByHash, friendly, getCertificate, issueOnchain } from '@/lib/chain';
import WalletModal, { WalletRequest } from './WalletModal';
import TabBar, { isTabbed } from './TabBar';
import { PublicNav, SideNav } from './Shell';

interface AppCtx {
  db: DB;
  dbRef: { current: DB | null };
  update: (f: (d: DB) => DB) => void;
  toast: (msg: string) => void;
  openWallet: (req: WalletRequest) => void;
  draft: Draft;
  setDraft: (d: Draft | ((prev: Draft) => Draft)) => void;
  goBack: () => void;
  login: (s: Session) => void;
  logout: () => void;
  resetDemo: () => void;
  verifyId: (id: string, via: string, replace?: boolean) => void;
  verifyHash: (hash: string, via: string) => void;
  logCheck: (c: Certificate | undefined, q: string, via: string) => void;
  issue: () => Promise<void>;
  issuedFile: { id: string; url: string; name: string } | null;
}

const Ctx = createContext<AppCtx | null>(null);
const DRAFT_KEY = 'certchain-draft';
export const useApp = () => useContext(Ctx) as AppCtx;

export default function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname() || '/';
  const [db, setDb] = useState<DB | null>(null);
  const dbRef = useRef<DB | null>(null);
  dbRef.current = db;
  const [wallet, setWallet] = useState<WalletRequest | null>(null);
  const [toastMsg, setToast] = useState('');
  const [draft, setDraftState] = useState<Draft>(emptyDraft);
  // Isian form penerbitan disimpan di sessionStorage supaya tidak hilang saat halaman di-refresh.
  // Berkas tidak ikut disimpan, jadi setelah refresh berkas perlu diunggah ulang.
  const setDraft = (d: Draft | ((prev: Draft) => Draft)) =>
    setDraftState((prev) => {
      const next = typeof d === 'function' ? d(prev) : d;
      try {
        const { name, nim, email, program, type, grad } = next;
        window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ name, nim, email, program, type, grad }));
      } catch {
        /* abaikan */
      }
      return next;
    });
  // PDF yang baru saja dicatat, supaya bisa diunduh dari halaman Sertifikat terbit.
  const [issuedFile, setIssuedFile] = useState<{ id: string; url: string; name: string } | null>(null);

  useEffect(() => {
    setDb(load());
    try {
      const s = window.sessionStorage.getItem(DRAFT_KEY);
      if (s) setDraftState({ ...emptyDraft(), ...JSON.parse(s) });
    } catch {
      /* abaikan */
    }
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(t);
  }, [toastMsg]);

  if (!db) {
    return (
      <div className="app">
        <p className="boot">Memuat…</p>
      </div>
    );
  }

  const update = (f: (d: DB) => DB) =>
    setDb((prev) => {
      if (!prev) return prev;
      const next = f(clone(prev));
      save(next);
      return next;
    });

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push(homeFor(dbRef.current?.session ?? null));
  };

  const login = (s: Session) => {
    update((d) => {
      d.session = s;
      return d;
    });
    router.replace(homeFor(s));
  };

  const logout = () => {
    update((d) => {
      d.session = null;
      return d;
    });
    router.replace('/');
  };

  const resetDemo = () => {
    const fresh = seed();
    fresh.session = dbRef.current?.session ?? null;
    save(fresh);
    setDb(fresh);
    setToast('Data demo dikembalikan.');
  };

  const logCheck = (c: Certificate | undefined, q: string, via: string) =>
    update((d) => {
      d.vlogs.unshift({ id: c ? c.id : null, q, via, at: new Date().toISOString(), result: c ? c.status : 'tidak' });
      d.vlogs = d.vlogs.slice(0, 200);
      return d;
    });

  const verifyId = (id: string, via: string, replace = false) => {
    const c = dbRef.current?.certs.find((x) => x.id === id);
    logCheck(c, id, via);
    const url = `/v/${encodeURIComponent(id)}?via=${via}`;
    if (replace) router.replace(url);
    else router.push(url);
  };

  const verifyHash = async (hash: string, via: string) => {
    const c = dbRef.current?.certs.find((x) => x.docHash === hash);
    logCheck(c, hash, via);
    if (c) return router.push(`/v/${c.id}?via=${via}`);
    // Tidak ada di data browser ini: cari langsung di kontrak Sepolia.
    if (chainReady()) {
      try {
        const r = await findByHash(hash);
        if (r.id) return router.push(`/v/${encodeURIComponent(r.id)}?via=${via}`);
      } catch {
        setToast('Blockchain tidak bisa dihubungi. Hasil hanya dari data di browser ini.');
      }
    }
    router.push(`/v/tidak-ditemukan?via=${via}&hash=${hash}`);
  };

  // Mode demo: transaksi disimulasikan. Mode Sepolia: hash dicatat ke kontrak lewat MetaMask,
  // sedangkan nama, NIM, dan berkas tetap disimpan di luar blockchain.
  const issue = async () => {
    const st = dbRef.current as DB;
    const s = st.session as Session;
    const d = draft;
    const fail = (msg: string): never => {
      update((x) => {
        pushTx(x, { type: 'gagal', label: 'Penerbitan gagal', ref: d.name.trim(), inst: s.name });
        return x;
      });
      throw new Error(msg);
    };
    if (!s.chain && st.settings.paused) fail('Penerbitan sedang dijeda oleh admin. Tidak ada perubahan tersimpan.');
    if (st.certs.some((c) => c.docHash === d.hash)) fail('Dokumen ini sudah pernah dicatat. Tidak ada perubahan tersimpan.');
    const mkId = (n: number) => `CERT-${new Date().getFullYear()}-${String(n).padStart(3, '0')}`;
    let seq = st.seq;
    let id = mkId(seq);
    let real: { hash: string; block: number } | undefined;
    if (s.chain) {
      try {
        // Nomor urut disimpan per browser, jadi cari ID yang belum dipakai di kontrak.
        for (let i = 0; i < 50 && ((await getCertificate(id)).status !== 0 || st.certs.some((c) => c.id === id)); i++) id = mkId(++seq);
        real = await issueOnchain(s.wallet as string, id, d.hash);
      } catch (e) {
        fail(friendly(e));
      }
    }
    update((x) => {
      const tx = pushTx(x, { type: 'terbit', label: 'Penerbitan', ref: id, inst: s.name }, real);
      x.seq = seq + 1;
      x.certs.unshift({
        id,
        name: d.name.trim(),
        nim: d.nim,
        email: d.email.trim(),
        program: d.program,
        type: d.type,
        graduatedAt: d.grad,
        issuedAt: tx.at,
        institution: s.name,
        issuer: s.wallet as string,
        status: 'valid',
        docHash: d.hash,
        txHash: tx.hash,
        block: tx.block,
        onchain: !!real
      });
      if (!x.users.some((u) => u.role === 'Holder' && u.email === d.email.trim())) {
        x.users.push({ name: d.name.trim(), email: d.email.trim(), role: 'Holder', org: s.name, status: 'aktif' });
      }
      return x;
    });
    if (d.fileUrl) setIssuedFile({ id, url: d.fileUrl, name: `${id}_${d.type}.pdf` });
    setDraft(emptyDraft());
    router.replace(`/issuer/issued/${id}`);
  };

  const ctx: AppCtx = {
    db, dbRef, update, toast: setToast, openWallet: setWallet, draft, setDraft, goBack,
    login, logout, resetDemo, verifyId, verifyHash, logCheck, issue, issuedFile
  };

  const role = db.session?.role;
  const showTabs = !!role && isTabbed(path, role);
  const admin = role === 'admin' && path.startsWith('/admin');
  // Versi website: pengguna yang sudah masuk mendapat navigasi samping, halaman publik mendapat navigasi atas.
  const inArea = !!role && path !== '/';

  return (
    <Ctx.Provider value={ctx}>
      <div className={`app${showTabs ? ' tabs-on' : ''}${admin ? ' admin' : ''}${inArea ? ' area' : ' pub'}${path === '/' ? ' home' : ''}`}>
        {inArea ? <SideNav path={path} /> : <PublicNav path={path} />}
        <main>{children}</main>
        {showTabs && role ? <TabBar role={role} path={path} onIssue={() => setDraft(emptyDraft())} /> : null}
      </div>
      {wallet ? <WalletModal req={wallet} wallet={db.session?.wallet} close={() => setWallet(null)} /> : null}
      <div aria-live="polite" className={toastMsg ? 'toast' : 'sr'}>
        {toastMsg}
      </div>
    </Ctx.Provider>
  );
}
