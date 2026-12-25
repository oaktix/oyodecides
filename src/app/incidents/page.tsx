'use client';

import React, { useState, useEffect } from 'react';
import { UserRole } from '@/types';
import { Header } from '@/components/common/Header';
import { Sidebar } from '@/components/common/Sidebar';
import { IncidentsView } from '@/components/incidents/IncidentsView';

export default function IncidentsPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentRole, setCurrentRole] = useState<UserRole>('SUPERVISOR');

  useEffect(() => {
    const savedRole = localStorage.getItem('oyo_session_role') as UserRole;
    if (savedRole) {
      setCurrentRole(savedRole);
    }
  }, []);

  return (
    <div className="layout-desktop">
      <Sidebar
        activeTab="incidents"
        onTabChange={() => {}}
        currentRole={currentRole}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="main-content" style={{ minHeight: '100dvh', background: 'var(--bg-canvas)' }}>
        <Header
          currentRole={currentRole}
          activeViewTitle="Live Incidents Stream"
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />

        <div className="animate-fade-in" style={{ padding: 'var(--space-6) 0' }}>
          <IncidentsView
            currentRole={currentRole}
            assignedLgaId={currentRole === 'SUPERVISOR' || currentRole === 'FIELD_AGENT' ? 'lga-ibadan-north' : undefined}
            assignedLgaName={currentRole === 'SUPERVISOR' || currentRole === 'FIELD_AGENT' ? 'Ibadan North' : undefined}
          />
        </div>
      </main>
    </div>
  );
}
