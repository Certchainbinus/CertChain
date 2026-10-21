'use client';

import CertificateView from '@/components/CertificateView';

export default function HolderCertificateDetailPage({ params }: { params: { id: string } }) {
  return <CertificateView id={decodeURIComponent(params.id)} />;
}
