'use client';

interface TopBarProps {
  onMenuClick: () => void;
  title: string;
}

export default function TopBar({ onMenuClick, title }: TopBarProps) {
  return (
    <header className="fixed top-0 left-0 right-0 md:left-64 h-14 bg-white border-b border-gray-200 z-10 flex items-center px-4 gap-4">
      <button
        onClick={onMenuClick}
        className="md:hidden p-2 rounded-lg hover:bg-gray-100 text-gray-600"
        aria-label="Toggle menu"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <h2 className="text-gray-800 font-semibold text-sm">{title}</h2>

      <div className="ml-auto flex items-center gap-2">
        <span className="text-xs text-gray-400">Offline Mode</span>
        <span className="w-2 h-2 rounded-full bg-primary inline-block" />
      </div>
    </header>
  );
}
