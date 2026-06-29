'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db';
import { seedDatabase } from '@/db/seed';
import { SummaryCard } from '@/components/DashboardCards';
import { formatRp, formatTanggal } from '@/lib/utils';

export default function DashboardPage() {
  useEffect(() => {
    seedDatabase();
  }, []);

  const keuangan = useLiveQuery(() => db.keuangan.toArray(), []);
  const donaturCount = useLiveQuery(() => db.donatur.count(), []);
  const proyek = useLiveQuery(() => db.proyek.toArray(), []);
  const transaksiTerakhir = useLiveQuery(
    () => db.keuangan.orderBy('tanggal').reverse().limit(5).toArray(),
    []
  );

  const saldo =
    keuangan?.reduce((acc, t) => {
      return t.jenis === 'masuk' ? acc + t.jumlah : acc - t.jumlah;
    }, 0) ?? 0;

  const proyekAktif = proyek?.filter((p) => p.status === 'berjalan').length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Image
          src="/logo.png"
          alt="Logo Yayasan SBC"
          width={56}
          height={56}
          className="rounded-xl object-cover border-2 border-gray-100 shadow-sm flex-shrink-0"
          priority
        />
        <div>
          <h1 className="text-xl font-bold text-gray-900">Yayasan Sukses Berkah Ceria</h1>
          <p className="text-gray-500 text-sm mt-0.5">Dashboard — Ringkasan aktivitas yayasan</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard
          title="Saldo Kas"
          value={formatRp(saldo)}
          icon="💳"
          subtitle="Total semua akun"
          color="bg-primary-light"
        />
        <SummaryCard
          title="Donatur Terdaftar"
          value={donaturCount ?? 0}
          icon="🤝"
          subtitle="Aktif bergabung"
          color="bg-blue-100"
        />
        <SummaryCard
          title="Proyek Aktif"
          value={proyekAktif}
          icon="🏗️"
          subtitle="Sedang berjalan"
          color="bg-amber-100"
        />
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Transaksi Terakhir */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900 text-sm">Transaksi Terakhir</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {transaksiTerakhir?.length === 0 && (
              <p className="p-4 text-gray-400 text-sm text-center">Belum ada transaksi</p>
            )}
            {transaksiTerakhir?.map((t) => (
              <div key={t.id} className="p-4 flex items-center gap-3">
                <span className="text-lg">{t.jenis === 'masuk' ? '⬆️' : '⬇️'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800 font-medium truncate">{t.keterangan}</p>
                  <p className="text-xs text-gray-400">{formatTanggal(t.tanggal)} · {t.akun}</p>
                </div>
                <span
                  className={`text-sm font-semibold flex-shrink-0 ${
                    t.jenis === 'masuk' ? 'text-primary' : 'text-danger'
                  }`}
                >
                  {t.jenis === 'masuk' ? '+' : '-'}{formatRp(t.jumlah)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Progress Proyek */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900 text-sm">Progress Proyek</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {proyek?.length === 0 && (
              <p className="p-4 text-gray-400 text-sm text-center">Belum ada proyek</p>
            )}
            {proyek?.map((p) => (
              <div key={p.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{p.nama}</p>
                    <p className="text-xs text-gray-400">{p.lokasi}</p>
                  </div>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${
                      p.status === 'berjalan'
                        ? 'bg-primary-light text-primary'
                        : p.status === 'selesai'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {p.status === 'berjalan' ? 'Berjalan' : p.status === 'selesai' ? 'Selesai' : 'Rencana'}
                  </span>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{formatRp(p.realisasi)} / {formatRp(p.anggaranTotal)}</span>
                    <span>{p.progress}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${p.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
