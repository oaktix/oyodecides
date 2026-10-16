'use client';

import React, { useState } from 'react';
import { Header } from '@/components/common/Header';
import { Sidebar } from '@/components/common/Sidebar';
import { AdminView } from '@/components/admin/AdminView';

export default function AdminPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="layout-desktop">
      <Sidebar
        activeTab="admin"
        onTabChange={() => {}}
        currentRole="SUPER_ADMIN"
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="main-content" style={{ minHeight: '100dvh', background: 'var(--bg-canvas)' }}>
        <Header
          currentRole="SUPER_ADMIN"
          onRoleChange={() => {}}
          activeViewTitle="System Administration & Audit Governance"
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />

        <div className="animate-fade-in" style={{ padding: 'var(--space-8) var(--space-8)' }}>
          <AdminView />
        </div>
      </main>
    </div>
  );
}
