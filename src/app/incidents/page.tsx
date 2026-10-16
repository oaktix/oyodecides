'use client';

import React, { useState } from 'react';
import { Header } from '@/components/common/Header';
import { Sidebar } from '@/components/common/Sidebar';
import { IncidentsView } from '@/components/incidents/IncidentsView';

export default function IncidentsPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="layout-desktop">
      <Sidebar
        activeTab="incidents"
        onTabChange={() => {}}
        currentRole="OWNER"
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="main-content" style={{ minHeight: '100dvh', background: 'var(--bg-canvas)' }}>
        <Header
          currentRole="OWNER"
          onRoleChange={() => {}}
          activeViewTitle="Live Incidents & Emergency SOS"
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />

        <div className="animate-fade-in" style={{ padding: 'var(--space-6) 0' }}>
          <IncidentsView />
        </div>
      </main>
    </div>
  );
}
