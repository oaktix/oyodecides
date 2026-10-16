'use client';

import React, { useState } from 'react';
import { Header } from '@/components/common/Header';
import { Sidebar } from '@/components/common/Sidebar';
import { LGADesksView } from '@/components/lga/LGADesksView';

export default function LGADesksPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="layout-desktop">
      <Sidebar
        activeTab="lga-desks"
        onTabChange={() => {}}
        currentRole="OWNER"
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="main-content" style={{ minHeight: '100dvh', background: 'var(--bg-canvas)' }}>
        <Header
          currentRole="OWNER"
          onRoleChange={() => {}}
          activeViewTitle="All 33 Local Governments"
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />

        <div className="animate-fade-in" style={{ padding: 'var(--space-6) 0' }}>
          <LGADesksView />
        </div>
      </main>
    </div>
  );
}
