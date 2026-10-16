'use client';

import React from 'react';
import { FieldAgentApp } from '@/components/field-agent/FieldAgentApp';

export default function FieldAgentPage() {
  return (
    <div style={{ background: 'var(--bg-canvas)', minHeight: '100dvh' }}>
      <FieldAgentApp />
    </div>
  );
}
