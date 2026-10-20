'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { CommsView } from '@/components/comms/CommsView';

export default function CommsPage() {
  const router = useRouter();

  return (
    <div style={{ background: 'var(--bg-canvas)', minHeight: '100dvh' }}>
      <CommsView onBackToDashboard={() => router.push('/portal')} />
    </div>
  );
}
