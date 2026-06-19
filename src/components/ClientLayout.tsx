'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/keuangan': 'Keuangan',
  '/donatur': 'Donatur & Donasi',
  '/proyek': 'Proyek',
};

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const title = pageTitles[pathname] ?? 'Yayasan SBC';

  return (
    <>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <TopBar onMenuClick={() => setSidebarOpen((v) => !v)} title={title} />
      <main className="md:ml-64 pt-14 min-h-screen bg-gray-50">
        <div className="p-4 md:p-6">{children}</div>
      </main>
    </>
  );
}
