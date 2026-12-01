import RoleGate from '@/components/RoleGate';

export default function IssuerLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate roles={['issuer']}>{children}</RoleGate>;
}
