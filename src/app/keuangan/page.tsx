'use client';

import { useMemo, useState, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db';
import { formatRp, formatTanggal, exportToCsv } from '@/lib/utils';
import ModalForm from '@/components/ModalForm';
import TransaksiForm, { KATEGORI_LABELS, KATEGORI_BADGE } from '@/components/forms/TransaksiForm';
import LaporanBulanan from '@/components/LaporanBulanan';
import ConfirmDialog from '@/components/ConfirmDialog';
import type { IKeuangan } from '@/types';

type TabUtama = 'transaksi' | 'laporan';
type FilterJenis = 'semua' | 'masuk' | 'keluar';

const BULAN_NAMES = [
  '', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export default function KeuanganPage() {
  const now = new Date();
  const [tabUtama, setTabUtama] = useState<TabUtama>('transaksi');
  const [filterJenis, setFilterJenis] = useState<FilterJenis>('semua');
  const [filterBulan, setFilterBulan] = useState(now.getMonth() + 1);
  const [filterTahun, setFilterTahun] = useState(now.getFullYear());
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState<IKeuangan | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<IKeuangan | null>(null);

  const transaksiAll = useLiveQuery(
    () => db.keuangan.orderBy('tanggal').reverse().toArray(),
    []
  );

  // Tahun yang tersedia dari data + tahun ini
  const tahunList = useMemo(() => {
    const years = new Set(
      transaksiAll?.map((t) => parseInt(t.tanggal.slice(0, 4), 10)) ?? []
    );
    years.add(now.getFullYear());
    return Array.from(years).sort((a, b) => b - a);
  }, [transaksiAll]);

  // Filtered by period (used for both Transaksi list summary and Laporan)
  const transaksiPeriode = useMemo(() => {
    const prefix = `${filterTahun}-${String(filterBulan).padStart(2, '0')}`;
    return (transaksiAll ?? []).filter((t) => t.tanggal.startsWith(prefix));
  }, [transaksiAll, filterBulan, filterTahun]);

  // Further filtered by jenis (for the list view only)
  const transaksiTampil = useMemo(() => {
    if (filterJenis === 'semua') return transaksiPeriode;
    return transaksiPeriode.filter((t) => t.jenis === filterJenis);
  }, [transaksiPeriode, filterJenis]);

  // Summary numbers always reflect the period (not the jenis filter)
  const totalMasuk = useMemo(
    () => transaksiPeriode.filter((t) => t.jenis === 'masuk').reduce((a, t) => a + t.jumlah, 0),
    [transaksiPeriode]
  );
  const totalKeluar = useMemo(
    () => transaksiPeriode.filter((t) => t.jenis === 'keluar').reduce((a, t) => a + t.jumlah, 0),
    [transaksiPeriode]
  );
  const saldo = totalMasuk - totalKeluar;

  const openTambah = () => {
    setEditData(undefined);
    setModalOpen(true);
  };

  const openEdit = (t: IKeuangan) => {
    setEditData(t);
    setModalOpen(true);
  };

  const handleDelete = async (t: IKeuangan) => {
    setDeleteTarget(t);
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id) return;
    await db.keuangan.delete(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setEditData(undefined);
  };

  const handleExport = useCallback(() => {
    const headers = ['Tanggal', 'Jenis', 'Kategori', 'Jumlah', 'Keterangan', 'Akun'];
    const rows = transaksiTampil.map((t) => [
      t.tanggal,
      t.jenis === 'masuk' ? 'Masuk' : 'Keluar',
      KATEGORI_LABELS[t.kategori],
      String(t.jumlah),
      t.keterangan,
      t.akun,
    ]);
    exportToCsv(
      `transaksi-${filterTahun}-${String(filterBulan).padStart(2, '0')}.csv`,
      headers,
      rows
    );
  }, [transaksiTampil, filterBulan, filterTahun]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Keuangan</h1>
          <p className="text-gray-500 text-sm mt-0.5">Pemasukan & pengeluaran yayasan</p>
        </div>
        <button
          onClick={openTambah}
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          + Tambah
        </button>
      </div>

      {/* Period filter */}
      <div className="flex items-center gap-2">
        <select
          value={filterBulan}
          onChange={(e) => setFilterBulan(Number(e.target.value))}
          className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          {BULAN_NAMES.slice(1).map((nama, i) => (
            <option key={i + 1} value={i + 1}>{nama}</option>
          ))}
        </select>
        <select
          value={filterTahun}
          onChange={(e) => setFilterTahun(Number(e.target.value))}
          className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          {tahunList.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        {(filterBulan !== now.getMonth() + 1 || filterTahun !== now.getFullYear()) && (
          <button
            onClick={() => { setFilterBulan(now.getMonth() + 1); setFilterTahun(now.getFullYear()); }}
            className="text-xs text-primary hover:underline"
          >
            Bulan ini
          </button>
        )}
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 p-4 text-center">
          <p className="text-xs text-gray-500 mb-1">Masuk</p>
          <p className="font-bold text-sm text-primary">{formatRp(totalMasuk)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4 text-center">
          <p className="text-xs text-gray-500 mb-1">Keluar</p>
          <p className="font-bold text-sm text-danger">{formatRp(totalKeluar)}</p>
        </div>
        <div className={`rounded-xl border p-4 text-center ${saldo >= 0 ? 'bg-primary-light border-primary/20' : 'bg-red-50 border-red-100'}`}>
          <p className="text-xs text-gray-500 mb-1">Saldo</p>
          <p className={`font-bold text-sm ${saldo >= 0 ? 'text-primary' : 'text-danger'}`}>
            {formatRp(saldo)}
          </p>
        </div>
      </div>

      {/* Tab utama */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {(['transaksi', 'laporan'] as TabUtama[]).map((t) => (
          <button
            key={t}
            onClick={() => setTabUtama(t)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              tabUtama === t
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t === 'transaksi' ? 'Transaksi' : 'Laporan'}
          </button>
        ))}
      </div>

      {/* Tab: Transaksi */}
      {tabUtama === 'transaksi' && (
        <div className="space-y-3">
          {/* Filter jenis */}
          <div className="flex gap-1.5">
            {(['semua', 'masuk', 'keluar'] as FilterJenis[]).map((j) => (
              <button
                key={j}
                onClick={() => setFilterJenis(j)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                  filterJenis === j
                    ? j === 'masuk'
                      ? 'bg-primary text-white border-primary'
                      : j === 'keluar'
                      ? 'bg-danger text-white border-danger'
                      : 'bg-gray-800 text-white border-gray-800'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {j === 'semua' ? 'Semua' : j === 'masuk' ? '⬆ Masuk' : '⬇ Keluar'}
              </button>
            ))}
            <span className="ml-auto text-xs text-gray-400 self-center">
              {transaksiTampil.length} transaksi
            </span>
            <button
              onClick={handleExport}
              disabled={transaksiTampil.length === 0}
              className="px-3 py-1 rounded-full text-xs font-medium border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              📥 CSV
            </button>
          </div>

          {/* List transaksi */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="divide-y divide-gray-50">
              {transaksiTampil.length === 0 && (
                <p className="p-8 text-gray-400 text-sm text-center">
                  Tidak ada transaksi
                </p>
              )}
              {transaksiTampil.map((t) => (
                <div key={t.id} className="p-4 flex items-start gap-3">
                  {/* Icon */}
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-base flex-shrink-0 mt-0.5 ${
                      t.jenis === 'masuk' ? 'bg-emerald-50' : 'bg-red-50'
                    }`}
                  >
                    {t.jenis === 'masuk' ? '⬆️' : '⬇️'}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 font-medium truncate">{t.keterangan}</p>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${KATEGORI_BADGE[t.kategori]}`}>
                        {KATEGORI_LABELS[t.kategori]}
                      </span>
                      <span className="text-xs text-gray-400">
                        {formatTanggal(t.tanggal)} · {t.akun}
                      </span>
                    </div>
                  </div>

                  {/* Jumlah + actions */}
                  <div className="text-right flex-shrink-0 space-y-1">
                    <p className={`text-sm font-semibold ${t.jenis === 'masuk' ? 'text-primary' : 'text-danger'}`}>
                      {t.jenis === 'masuk' ? '+' : '-'}{formatRp(t.jumlah)}
                    </p>
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => openEdit(t)}
                        className="text-xs text-gray-400 hover:text-primary transition-colors"
                      >
                        edit
                      </button>
                      <button
                        onClick={() => handleDelete(t)}
                        className="text-xs text-gray-400 hover:text-danger transition-colors"
                      >
                        hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Laporan */}
      {tabUtama === 'laporan' && (
        <LaporanBulanan
          transaksi={transaksiPeriode}
          bulan={filterBulan}
          tahun={filterTahun}
        />
      )}

      {/* Modal tambah / edit */}
      <ModalForm
        isOpen={modalOpen}
        onClose={handleModalClose}
        title={editData ? 'Edit Transaksi' : 'Tambah Transaksi'}
      >
        <TransaksiForm editData={editData} onClose={handleModalClose} />
      </ModalForm>

      {/* Confirm Delete */}
      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="Hapus Transaksi"
        message={`Hapus transaksi "${deleteTarget?.keterangan}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
