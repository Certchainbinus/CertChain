'use client';

import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { CertStatus, DB, Draft, Session } from '@/lib/types';
import { emptyDraft, load, pushTx, save, seed } from '@/lib/store';
import { clone, homeFor } from '@/lib/utils';
import { chainReady, findByHash, friendly, getCertificate, issueOnchain } from '@/lib/chain';
import { ServerCert, api, backend, uploadPdf } from '@/lib/api';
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
  logCheck: (id: string | null, q: string, via: string, result: CertStatus | 'tidak') => void;
  issue: () => Promise<void>;
  issuedFile: { id: string; url: string; name: string } | null;
  issuedNote: IssuedNote | null;
}

/** Hasil penyimpanan data pelengkap ke server setelah sertifikat tercatat di blockchain. */
export interface IssuedNote {
  id: string;
  saved: boolean;
  file?: boolean;
  emailed?: boolean;
  holderCreated?: boolean;
  tempPassword?: string;
  error?: string;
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
  const [issuedNote, setIssuedNote] = useState<IssuedNote | null>(null);
  const synced = useRef('');

  useEffect(() => {
    setDb(load());
    try {
      const s = window.sessionStorage.getItem(DRAFT_KEY);
      if (s) setDraftState({ ...emptyDraft(), ...JSON.parse(s) });
    } catch {
      /* abaikan */
    }
  }, []);

  // Lulusan yang masuk lewat akun server: ambil sertifikat dan riwayat pemeriksaannya.
  const holderKey = db?.session?.role === 'holder' && db.session.api ? db.session.email || '' : '';
  useEffect(() => {
    if (!holderKey || synced.current === holderKey) return;
    synced.current = holderKey;
    api<{ certs: ServerCert[]; checks: { id: string; q: string; via: string; result: CertStatus | 'tidak'; at: string }[] }>('/api/me')
      .then((me) =>
        setDb((prev) => {
          if (!prev) return prev;
          const next = clone(prev);
          for (const c of me.certs) {
            const row = {
              id: c.id, name: c.name, nim: c.nim, email: c.email, program: c.program, type: c.type, graduatedAt: c.graduatedAt.slice(0, 10),
              issuedAt: c.issuedAt, institution: c.institution, issuer: c.issuer, status: c.status, docHash: c.docHash, txHash: c.txHash,
              block: c.block, revokedAt: c.revokedAt || undefined, reason: c.reason || undefined, onchain: true, hasFile: c.hasFile
            };
            const i = next.certs.findIndex((x) => x.id === c.id);
            if (i >= 0) next.certs[i] = { ...next.certs[i], ...row };
            else next.certs.unshift(row);
          }
          const seen = new Set(next.vlogs.map((v) => `${v.id}|${v.at}`));
          for (const v of me.checks) if (!seen.has(`${v.id}|${v.at}`)) next.vlogs.push(v);
          next.vlogs.sort((x, y) => y.at.localeCompare(x.at));
          save(next);
          return next;
        })
      )
      .catch((e) => {
        if ((e as { status?: number }).status === 401) {
          synced.current = '';
          setToast('Sesi berakhir. Silakan masuk lagi.');
        }
      });
  }, [holderKey]);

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
    if (dbRef.current?.session?.api) void api('/api/auth/logout', { body: {} }).catch(() => null);
    synced.current = '';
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

  // Dicatat setelah hasil verifikasi diketahui (termasuk hasil dari kontrak), lalu dikirim ke server bila ada.
  const logCheck = (id: string | null, q: string, via: string, result: CertStatus | 'tidak') => {
    update((d) => {
      d.vlogs.unshift({ id, q, via, at: new Date().toISOString(), result });
      d.vlogs = d.vlogs.slice(0, 200);
      return d;
    });
    void backend()
      .then((be) => (be.db ? api('/api/verifications', { body: { id, q, via, result } }) : null))
      .catch(() => null);
  };

  const verifyId = (id: string, via: string, replace = false) => {
    const url = `/v/${encodeURIComponent(id)}?via=${via}`;
    if (replace) router.replace(url);
    else router.push(url);
  };

  const verifyHash = async (hash: string, via: string) => {
    const c = dbRef.current?.certs.find((x) => x.docHash === hash);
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
    const be = s.chain ? await backend() : null;
    if (s.chain) {
      try {
        // ID dari nomor urut di server bila backend aktif, jika tidak dari nomor urut di browser.
        // ID yang sudah dipakai di kontrak atau di browser ini dilewati.
        const pick = async (): Promise<string> => {
          if (be?.db) {
            try {
              return (await api<{ id: string }>('/api/next-id', { body: { min: seq } })).id;
            } catch {
              /* pakai nomor urut lokal */
            }
          }
          return mkId(seq);
        };
        id = await pick();
        for (let i = 0; i < 50 && ((await getCertificate(id)).status !== 0 || st.certs.some((c) => c.id === id)); i++) {
          seq = Math.max(seq, Number(id.split('-')[2]) || seq) + 1;
          id = await pick();
        }
        seq = Math.max(seq, Number(id.split('-')[2]) || seq);
        real = await issueOnchain(s.wallet as string, id, d.hash);
      } catch (e) {
        fail(friendly(e));
      }
    }
    // Data pelengkap (nama, NIM, email, PDF) ke server. Server mengecek transaksinya di kontrak dulu.
    let note: IssuedNote | null = null;
    if (real && be?.db) {
      try {
        let fileUrl: string | undefined;
        if (be.blob && d.fileUrl) fileUrl = await uploadPdf(id, real.hash, await (await fetch(d.fileUrl)).blob());
        const r = await api<{ emailed: boolean; holderCreated: boolean; tempPassword?: string }>('/api/certificates', {
          body: {
            id, txHash: real.hash, name: d.name.trim(), nim: d.nim, email: d.email.trim(), program: d.program, type: d.type,
            graduatedAt: d.grad, institution: s.name, fileUrl
          }
        });
        note = { id, saved: true, file: !!fileUrl, emailed: r.emailed, holderCreated: r.holderCreated, tempPassword: r.tempPassword };
      } catch (e) {
        note = { id, saved: false, error: (e as Error).message };
      }
    }
    setIssuedNote(note);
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
        onchain: !!real,
        hasFile: !!note?.file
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
    login, logout, resetDemo, verifyId, verifyHash, logCheck, issue, issuedFile, issuedNote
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
