'use client';

import { useCallback } from 'react';
import type { IKeuangan } from '@/types';
import { formatRp, exportToCsv } from '@/lib/utils';
import { KATEGORI_LABELS, KATEGORI_BADGE } from '@/components/forms/TransaksiForm';

const BULAN_NAMES = [
  '', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const SEMUA_KATEGORI: IKeuangan['kategori'][] = ['donasi', 'pembangunan', 'operasional', 'dakwah'];

interface Props {
  transaksi: IKeuangan[];
  bulan: number;
  tahun: number;
}

export default function LaporanBulanan({ transaksi, bulan, tahun }: Props) {
  const totalMasuk = transaksi
    .filter((t) => t.jenis === 'masuk')
    .reduce((a, t) => a + t.jumlah, 0);
  const totalKeluar = transaksi
    .filter((t) => t.jenis === 'keluar')
    .reduce((a, t) => a + t.jumlah, 0);
  const saldo = totalMasuk - totalKeluar;

  const perKategori = SEMUA_KATEGORI.map((k) => {
    const masuk = transaksi
      .filter((t) => t.kategori === k && t.jenis === 'masuk')
      .reduce((a, t) => a + t.jumlah, 0);
    const keluar = transaksi
      .filter((t) => t.kategori === k && t.jenis === 'keluar')
      .reduce((a, t) => a + t.jumlah, 0);
    return { kategori: k, masuk, keluar };
  }).filter((k) => k.masuk > 0 || k.keluar > 0);

  const handleExport = useCallback(() => {
    const headers = ['Kategori', 'Masuk (Rp)', 'Keluar (Rp)', 'Net (Rp)'];
    const rows = perKategori.map(({ kategori, masuk, keluar }) => [
      KATEGORI_LABELS[kategori],
      String(masuk),
      String(keluar),
      String(masuk - keluar),
    ]);
    // Add summary rows
    rows.push(['TOTAL MASUK', String(totalMasuk), '', '']);
    rows.push(['TOTAL KELUAR', '', String(totalKeluar), '']);
    rows.push(['SALDO', '', '', String(saldo)]);
    exportToCsv(
      `laporan-${BULAN_NAMES[bulan]}-${tahun}.csv`,
      headers,
      rows
    );
  }, [perKategori, totalMasuk, totalKeluar, saldo, bulan, tahun]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-gray-900">
            Laporan {BULAN_NAMES[bulan]} {tahun}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">{transaksi.length} transaksi</p>
        </div>
        <button
          onClick={handleExport}
          disabled={transaksi.length === 0}
          className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          📥 Export CSV
        </button>
      </div>

      {/* Ringkasan periode */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-emerald-50 rounded-xl p-4 text-center">
          <p className="text-xs text-gray-500 mb-1">Total Masuk</p>
          <p className="font-bold text-sm text-primary">{formatRp(totalMasuk)}</p>
        </div>
        <div className="bg-red-50 rounded-xl p-4 text-center">
          <p className="text-xs text-gray-500 mb-1">Total Keluar</p>
          <p className="font-bold text-sm text-danger">{formatRp(totalKeluar)}</p>
        </div>
        <div className={`rounded-xl p-4 text-center ${saldo >= 0 ? 'bg-primary-light' : 'bg-red-50'}`}>
          <p className="text-xs text-gray-500 mb-1">Saldo Bulan</p>
          <p className={`font-bold text-sm ${saldo >= 0 ? 'text-primary' : 'text-danger'}`}>
            {saldo >= 0 ? '+' : ''}{formatRp(saldo)}
          </p>
        </div>
      </div>

      {/* Rincian per kategori */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-50">
          <h3 className="text-sm font-semibold text-gray-700">Rincian per Kategori</h3>
        </div>
        <div className="divide-y divide-gray-50">
          {perKategori.length === 0 ? (
            <p className="p-8 text-sm text-center text-gray-400">
              Tidak ada transaksi pada bulan ini
            </p>
          ) : (
            perKategori.map(({ kategori, masuk, keluar }) => {
              const net = masuk - keluar;
              return (
                <div key={kategori} className="px-4 py-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${KATEGORI_BADGE[kategori]}`}>
                      {KATEGORI_LABELS[kategori]}
                    </span>
                    <span className={`text-sm font-semibold ${net >= 0 ? 'text-primary' : 'text-danger'}`}>
                      {net >= 0 ? '+' : ''}{formatRp(net)}
                    </span>
                  </div>
                  <div className="flex gap-4 text-xs text-gray-400">
                    {masuk > 0 && (
                      <span className="text-emerald-600">↑ {formatRp(masuk)}</span>
                    )}
                    {keluar > 0 && (
                      <span className="text-danger">↓ {formatRp(keluar)}</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bar chart visual per kategori */}
      {perKategori.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-700">Proporsi Pengeluaran</h3>
          {perKategori
            .filter((k) => k.keluar > 0)
            .sort((a, b) => b.keluar - a.keluar)
            .map(({ kategori, keluar }) => {
              const pct = totalKeluar > 0 ? Math.round((keluar / totalKeluar) * 100) : 0;
              return (
                <div key={kategori}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600">{KATEGORI_LABELS[kategori]}</span>
                    <span className="text-gray-500">{pct}% · {formatRp(keluar)}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
