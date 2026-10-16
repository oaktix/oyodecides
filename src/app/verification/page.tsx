'use client';

import React, { useState } from 'react';
import { Header } from '@/components/common/Header';
import { Sidebar } from '@/components/common/Sidebar';
import { ReviewDeskView } from '@/components/reviewer/ReviewDeskView';

export default function ReviewerDeskPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="layout-desktop">
      <Sidebar
        activeTab="reviewer-desk"
        onTabChange={() => {}}
        currentRole="REVIEWER"
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="main-content" style={{ minHeight: '100dvh', background: 'var(--bg-canvas)' }}>
        <Header
          currentRole="REVIEWER"
          onRoleChange={() => {}}
          activeViewTitle="Results Verification &amp; Audit Desk"
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />

        <div className="animate-fade-in" style={{ flex: 1, width: '100%' }}>
          <ReviewDeskView />
        </div>
      </main>
    </div>
  );
}
