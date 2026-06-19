'use client';

import { formatRp } from '@/lib/utils';

interface CardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: string;
  color?: string;
}

export function SummaryCard({ title, value, subtitle, icon, color = 'bg-primary' }: CardProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-start gap-4">
      <div className={`${color} w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-gray-500 text-xs font-medium uppercase tracking-wide">{title}</p>
        <p className="text-gray-900 text-xl font-bold mt-0.5 truncate">{value}</p>
        {subtitle && <p className="text-gray-400 text-xs mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

interface SaldoKasProps {
  saldo: number;
}

export function SaldoCard({ saldo }: SaldoKasProps) {
  return (
    <SummaryCard
      title="Saldo Kas"
      value={formatRp(saldo)}
      icon="💳"
      subtitle="Total semua akun"
    />
  );
}
