import RoleGate from '@/components/RoleGate';

export default function HolderLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate roles={['holder']}>{children}</RoleGate>;
}
