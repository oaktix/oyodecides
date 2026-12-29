'use client';

import React from 'react';
import { SituationRoomView } from '@/components/situation-room/SituationRoomView';

/**
 * Direct, ungated Situation Room view (no OTP sign-in).
 * Route: /situation-room
 */
export default function SituationRoomDirectPage() {
  return (
    <main style={{ minHeight: '100vh', backgroundColor: 'var(--bg-canvas, #F8F9FA)', padding: '16px 20px' }}>
      <SituationRoomView key="situation-room-direct" />
    </main>
  );
}
