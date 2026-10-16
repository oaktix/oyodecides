'use client';

import React, { useState } from 'react';
import { Header } from '@/components/common/Header';
import { Sidebar } from '@/components/common/Sidebar';
import { PublicPortalView } from '@/components/public/PublicPortalView';

export default function EvidenceLedgerPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="layout-desktop">
      <Sidebar
        activeTab="evidence"
        onTabChange={() => {}}
        currentRole="REVIEWER"
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="main-content" style={{ minHeight: '100dvh', background: 'var(--bg-canvas)' }}>
        <Header
          currentRole="REVIEWER"
          onRoleChange={() => {}}
          activeViewTitle="Internal Audited Returns Ledger"
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />

        <div className="animate-fade-in" style={{ flex: 1, width: '100%' }}>
          <PublicPortalView />
        </div>
      </main>
    </div>
  );
}
