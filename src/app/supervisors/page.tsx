'use client';

import React, { useState } from 'react';
import { Header } from '@/components/common/Header';
import { Sidebar } from '@/components/common/Sidebar';
import { ReviewerAgentManagementView } from '@/components/reviewer/ReviewerAgentManagementView';

export default function SupervisorsPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="layout-desktop">
      <Sidebar
        activeTab="supervisor"
        onTabChange={() => {}}
        currentRole="SUPERVISOR"
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="main-content" style={{ minHeight: '100dvh', background: 'var(--bg-canvas)' }}>
        <Header
          currentRole="SUPERVISOR"
          activeViewTitle="Field Supervisors & Agent Telemetry"
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />

        <div className="animate-fade-in" style={{ padding: 'var(--space-8) var(--space-8)' }}>
          <ReviewerAgentManagementView />
        </div>
      </main>
    </div>
  );
}
