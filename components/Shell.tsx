'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from './AppProvider';
import { TABS, isActive } from './TabBar';
import { Icon } from './ui';
import { emptyDraft } from '@/lib/store';
import { short } from '@/lib/utils';

// Navigasi samping untuk versi website (layar lebar). Di HP tidak tampil, diganti tab bar.
export function SideNav({ path }: { path: string }) {
  const a = useApp();
  const router = useRouter();
  const s = a.db.session!;
  const items = TABS[s.role].filter((t) => !(s.role === 'issuer' && t.primary));
  const area = s.role === 'issuer' ? 'Kampus penerbit' : s.role === 'admin' ? 'Admin platform' : 'Lulusan';

  return (
    <aside className="side d-only" aria-label="Navigasi">
      <Link href={items[0].href} className="side-brand">
        <i aria-hidden="true" />
        <span>CertChain</span>
      </Link>
      <div className="side-org">
        <span className="t2">{area}</span>
        <span className="t1">{s.name}</span>
      </div>
      {s.role === 'issuer' ? (
        <button
          type="button"
          className="btn side-cta"
          onClick={() => {
            a.setDraft(emptyDraft());
            router.push('/issuer/issue');
          }}
        >
          <Icon n="plus" s={18} />
          Terbitkan sertifikat
        </button>
      ) : null}
      <nav className="side-nav">
        {items.map((t) => (
          <Link key={t.href} href={t.href} className="side-link" aria-current={isActive(t.href, path) ? 'page' : undefined}>
            <Icon n={t.icon} s={20} />
            {t.href === '/profile' && s.role === 'issuer' ? 'Profil institusi' : t.label === 'Log' && s.role === 'issuer' ? 'Log penerbitan' : t.label === 'Sertifikat' && s.role === 'issuer' ? 'Daftar sertifikat' : t.label}
          </Link>
        ))}
        <Link href="/verify" className="side-link" aria-current={path === '/verify' ? 'page' : undefined}>
          <Icon n="search" s={20} />
          Verifikasi sertifikat
        </Link>
      </nav>
      <div className="side-foot">
        {s.wallet ? (
          <p className="side-wallet">
            <span className="dot" />
            <span className="mono">{short(s.wallet)}</span>
            <span className="t2">{s.chain ? 'Sepolia (blockchain asli)' : 'Mode demo'}</span>
          </p>
        ) : (
          <p className="side-wallet">
            <span className="t2">{s.email}</span>
          </p>
        )}
        <button type="button" className="link quiet" onClick={a.logout}>
          Keluar
        </button>
      </div>
    </aside>
  );
}

// Navigasi atas untuk halaman publik di versi website.
export function PublicNav({ path }: { path: string }) {
  const links: [string, string][] = [
    ['/scan', 'Pindai QR'],
    ['/verify', 'Verifikasi'],
    ['/info', 'Cara kerja'],
    ['/register', 'Daftarkan institusi']
  ];
  return (
    <header className="pubnav d-only">
      <div className="pubnav-in">
        <Link href="/" className="side-brand">
          <i aria-hidden="true" />
          <span>CertChain</span>
        </Link>
        <nav className="pubnav-links" aria-label="Navigasi utama">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="pub-link" aria-current={path === href ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        {path !== '/' ? (
          <Link href="/" className="btn sm">
            Masuk
          </Link>
        ) : (
          <span />
        )}
      </div>
    </header>
  );
}
