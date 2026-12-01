'use client';

import Link from 'next/link';
import { Icon } from './ui';
import type { Role } from '@/lib/types';

type Tab = { href: string; label: string; icon: string; primary?: boolean };

export const TABS: Record<Role, Tab[]> = {
  issuer: [
    { href: '/issuer', label: 'Beranda', icon: 'home' },
    { href: '/issuer/certificates', label: 'Sertifikat', icon: 'file' },
    { href: '/issuer/issue', label: 'Terbitkan', icon: 'plus', primary: true },
    { href: '/issuer/log', label: 'Log', icon: 'clock' },
    { href: '/profile', label: 'Institusi', icon: 'building' }
  ],
  holder: [
    { href: '/holder', label: 'Beranda', icon: 'home' },
    { href: '/holder/certificate', label: 'Sertifikat', icon: 'file' },
    { href: '/holder/share', label: 'QR Saya', icon: 'qr', primary: true },
    { href: '/holder/history', label: 'Riwayat', icon: 'clock' },
    { href: '/profile', label: 'Profil', icon: 'user' }
  ],
  admin: [
    { href: '/admin', label: 'Beranda', icon: 'home' },
    { href: '/admin/institutions', label: 'Institusi', icon: 'building' },
    { href: '/admin/users', label: 'Pengguna', icon: 'users' },
    { href: '/admin/transactions', label: 'Log', icon: 'chain' },
    { href: '/admin/settings', label: 'Sistem', icon: 'sliders' }
  ]
};

export const isActive = (href: string, path: string) =>
  href === path ||
  (href === '/holder/certificate' && path.startsWith('/holder/certificate')) ||
  (href === '/issuer/certificates' && path.startsWith('/v/'));

export function isTabbed(path: string, role?: Role) {
  if (!role) return false;
  return TABS[role].some((t) => !t.primary && isActive(t.href, path)) || (role === 'holder' && path === '/holder/share');
}

export default function TabBar({ role, path, onIssue }: { role: Role; path: string; onIssue: () => void }) {
  return (
    <nav className="tabbar" aria-label="Navigasi utama">
      {TABS[role].map((t) => {
        const active = isActive(t.href, path);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={t.primary ? 'tb primary' : 'tb'}
            aria-current={active ? 'page' : undefined}
            onClick={t.href === '/issuer/issue' ? onIssue : undefined}
          >
            {t.primary ? (
              <span className="pill">
                <Icon n={t.icon} s={18} />
              </span>
            ) : (
              <Icon n={t.icon} />
            )}
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
