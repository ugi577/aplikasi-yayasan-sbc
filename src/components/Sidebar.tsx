'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/', label: 'Dashboard', icon: '🏠' },
  { href: '/keuangan', label: 'Keuangan', icon: '💰' },
  { href: '/donatur', label: 'Donatur & Donasi', icon: '🤝' },
  { href: '/proyek', label: 'Proyek', icon: '🏗️' },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={[
          'fixed top-0 left-0 h-full w-64 z-30',
          'flex flex-col',
          'transition-transform duration-300',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          'md:translate-x-0',
        ].join(' ')}
        style={{ backgroundColor: '#1a2e1a' }}
      >
        {/* Logo / Brand */}
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="Logo Yayasan SBC"
              width={44}
              height={44}
              className="rounded-xl object-cover border-2 border-white/20 shadow-md flex-shrink-0"
              priority
            />
            <div>
              <h1 className="text-white font-bold text-sm leading-tight">
                Yayasan<br />
                <span className="text-primary-muted text-base">Sukses Berkah Ceria</span>
              </h1>
              <p className="text-white/50 text-xs mt-1">Towuti, Luwu Timur</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const isActive =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={[
                  'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-white'
                    : 'text-white/70 hover:bg-white/10 hover:text-white',
                ].join(' ')}
              >
                <span>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-white/10">
          <p className="text-white/40 text-xs text-center">v1.0.0 — Offline First</p>
        </div>
      </aside>
    </>
  );
}
