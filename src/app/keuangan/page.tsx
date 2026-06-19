'use client';

import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db';
import { formatRp, formatTanggal } from '@/lib/utils';
import ModalForm from '@/components/ModalForm';
import type { IKeuangan } from '@/types';

const KATEGORI_LABELS: Record<IKeuangan['kategori'], string> = {
  donasi: 'Donasi',
  pembangunan: 'Pembangunan',
  operasional: 'Operasional',
  dakwah: 'Dakwah',
};

const emptyForm: Omit<IKeuangan, 'id'> = {
  jenis: 'masuk',
  kategori: 'donasi',
  jumlah: 0,
  tanggal: new Date().toISOString().slice(0, 10),
  keterangan: '',
  akun: 'Kas Utama',
};

export default function KeuanganPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<IKeuangan, 'id'>>(emptyForm);
  const [saving, setSaving] = useState(false);

  const transaksi = useLiveQuery(
    () => db.keuangan.orderBy('tanggal').reverse().toArray(),
    []
  );

  const saldo =
    transaksi?.reduce((acc, t) => (t.jenis === 'masuk' ? acc + t.jumlah : acc - t.jumlah), 0) ?? 0;
  const totalMasuk =
    transaksi?.filter((t) => t.jenis === 'masuk').reduce((a, t) => a + t.jumlah, 0) ?? 0;
  const totalKeluar =
    transaksi?.filter((t) => t.jenis === 'keluar').reduce((a, t) => a + t.jumlah, 0) ?? 0;

  const handleSave = async () => {
    if (!form.keterangan || form.jumlah <= 0) return;
    setSaving(true);
    await db.keuangan.add(form);
    setSaving(false);
    setModalOpen(false);
    setForm(emptyForm);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus transaksi ini?')) return;
    await db.keuangan.delete(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Keuangan</h1>
          <p className="text-gray-500 text-sm mt-0.5">Catatan pemasukan & pengeluaran</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          + Tambah
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 p-4 text-center">
          <p className="text-xs text-gray-500 mb-1">Saldo</p>
          <p className={`font-bold text-base ${saldo >= 0 ? 'text-primary' : 'text-danger'}`}>
            {formatRp(saldo)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4 text-center">
          <p className="text-xs text-gray-500 mb-1">Total Masuk</p>
          <p className="font-bold text-base text-primary">{formatRp(totalMasuk)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4 text-center">
          <p className="text-xs text-gray-500 mb-1">Total Keluar</p>
          <p className="font-bold text-base text-danger">{formatRp(totalKeluar)}</p>
        </div>
      </div>

      {/* Transaksi List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="divide-y divide-gray-50">
          {transaksi?.length === 0 && (
            <p className="p-8 text-gray-400 text-sm text-center">Belum ada transaksi</p>
          )}
          {transaksi?.map((t) => (
            <div key={t.id} className="p-4 flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm flex-shrink-0 ${
                  t.jenis === 'masuk' ? 'bg-primary-light' : 'bg-red-50'
                }`}
              >
                {t.jenis === 'masuk' ? '⬆️' : '⬇️'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-900 font-medium truncate">{t.keterangan}</p>
                <p className="text-xs text-gray-400">
                  {formatTanggal(t.tanggal)} · {KATEGORI_LABELS[t.kategori]} · {t.akun}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className={`text-sm font-semibold ${t.jenis === 'masuk' ? 'text-primary' : 'text-danger'}`}>
                  {t.jenis === 'masuk' ? '+' : '-'}{formatRp(t.jumlah)}
                </p>
                <button
                  onClick={() => handleDelete(t.id!)}
                  className="text-xs text-gray-400 hover:text-danger transition-colors"
                >
                  hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      <ModalForm isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Transaksi">
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Jenis</label>
            <div className="flex gap-2">
              {(['masuk', 'keluar'] as const).map((j) => (
                <button
                  key={j}
                  onClick={() => setForm((f) => ({ ...f, jenis: j }))}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                    form.jenis === j
                      ? j === 'masuk'
                        ? 'bg-primary text-white border-primary'
                        : 'bg-danger text-white border-danger'
                      : 'bg-white text-gray-600 border-gray-200'
                  }`}
                >
                  {j === 'masuk' ? '⬆️ Masuk' : '⬇️ Keluar'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Kategori</label>
            <select
              value={form.kategori}
              onChange={(e) => setForm((f) => ({ ...f, kategori: e.target.value as IKeuangan['kategori'] }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {Object.entries(KATEGORI_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Jumlah (Rp)</label>
            <input
              type="number"
              value={form.jumlah || ''}
              onChange={(e) => setForm((f) => ({ ...f, jumlah: Number(e.target.value) }))}
              placeholder="0"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Tanggal</label>
            <input
              type="date"
              value={form.tanggal}
              onChange={(e) => setForm((f) => ({ ...f, tanggal: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Keterangan</label>
            <input
              type="text"
              value={form.keterangan}
              onChange={(e) => setForm((f) => ({ ...f, keterangan: e.target.value }))}
              placeholder="Deskripsi transaksi..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Akun</label>
            <select
              value={form.akun}
              onChange={(e) => setForm((f) => ({ ...f, akun: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option>Kas Utama</option>
              <option>Rekening Bank</option>
              <option>Kas Kecil</option>
            </select>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-primary text-white py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
          </button>
        </div>
      </ModalForm>
    </div>
  );
}
