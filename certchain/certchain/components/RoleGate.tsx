'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from './AppProvider';
import type { Role } from '@/lib/types';

export default function RoleGate({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const a = useApp();
  const router = useRouter();
  const ok = !!a.db.session && roles.includes(a.db.session.role);

  useEffect(() => {
    if (ok) return;
    // Tunggu sebentar supaya perubahan sesi (login/logout) sudah tersimpan sebelum mengalihkan.
    const t = setTimeout(() => {
      const s = a.dbRef.current?.session;
      if (!s || !roles.includes(s.role)) router.replace('/');
    }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ok]);

  return ok ? <>{children}</> : null;
}
