'use client';

import React, { useState } from 'react';
import { Header } from '@/components/common/Header';
import { Sidebar } from '@/components/common/Sidebar';
import { DiscrepancyWorkspaceView } from '@/components/discrepancies/DiscrepancyWorkspaceView';

export default function DiscrepanciesPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="layout-desktop">
      <Sidebar
        activeTab="discrepancies"
        onTabChange={() => {}}
        currentRole="REVIEWER"
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="main-content" style={{ minHeight: '100dvh', background: 'var(--bg-canvas)' }}>
        <Header
          currentRole="REVIEWER"
          onRoleChange={() => {}}
          activeViewTitle="Result Discrepancy Workspace"
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />

        <div className="animate-fade-in">
          <DiscrepancyWorkspaceView />
        </div>
      </main>
    </div>
  );
}
