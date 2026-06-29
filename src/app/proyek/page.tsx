'use client';

import { useState, useMemo, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db';
import { formatRp, formatTanggal, exportToCsv } from '@/lib/utils';
import ModalForm from '@/components/ModalForm';
import ConfirmDialog from '@/components/ConfirmDialog';
import type { IProyek, ITahapan } from '@/types';

const STATUS_LABELS: Record<IProyek['status'], string> = {
  berjalan: 'Berjalan',
  rencana: 'Rencana',
  selesai: 'Selesai',
};

const STATUS_TAHAPAN_LABELS: Record<ITahapan['status'], string> = {
  selesai: 'Selesai',
  berjalan: 'Berjalan',
  belum: 'Belum',
};

const emptyProyek: Omit<IProyek, 'id'> = {
  nama: '',
  lokasi: '',
  anggaranTotal: 0,
  realisasi: 0,
  progress: 0,
  status: 'rencana',
  tahapan: [
    { nama: 'Perencanaan & Desain', progress: 0, status: 'belum' },
    { nama: 'Konstruksi', progress: 0, status: 'belum' },
    { nama: 'Finishing', progress: 0, status: 'belum' },
  ],
  mulai: null,
  target: '',
};

export default function ProyekPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProyek, setEditingProyek] = useState<IProyek | null>(null);
  const [form, setForm] = useState<Omit<IProyek, 'id'>>(emptyProyek);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IProyek | null>(null);

  // Search / filter
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | IProyek['status']>('semua');

  const proyekAll = useLiveQuery(() => db.proyek.toArray(), []);

  const proyek = useMemo(() => {
    let list = proyekAll ?? [];
    if (statusFilter !== 'semua') {
      list = list.filter((p) => p.status === statusFilter);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.nama.toLowerCase().includes(q) ||
          p.lokasi.toLowerCase().includes(q)
      );
    }
    return list;
  }, [proyekAll, statusFilter, search]);

  const openTambah = () => {
    setEditingProyek(null);
    setForm(emptyProyek);
    setModalOpen(true);
  };

  const openEdit = (p: IProyek) => {
    setEditingProyek(p);
    setForm({
      nama: p.nama,
      lokasi: p.lokasi,
      anggaranTotal: p.anggaranTotal,
      realisasi: p.realisasi,
      progress: p.progress,
      status: p.status,
      tahapan: p.tahapan.map((t) => ({ ...t })),
      mulai: p.mulai,
      target: p.target,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.nama || !form.target) return;
    setSaving(true);
    if (editingProyek?.id !== undefined) {
      await db.proyek.update(editingProyek.id, form);
    } else {
      await db.proyek.add(form);
    }
    setSaving(false);
    setModalOpen(false);
    setEditingProyek(null);
    setForm(emptyProyek);
  };

  const handleDelete = (p: IProyek) => {
    setDeleteTarget(p);
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id) return;
    await db.proyek.delete(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleExport = useCallback(() => {
    const headers = ['Nama Proyek', 'Lokasi', 'Status', 'Progress (%)', 'Realisasi (Rp)', 'Anggaran (Rp)', 'Mulai', 'Target'];
    const rows = proyek.map((p) => [
      p.nama,
      p.lokasi,
      STATUS_LABELS[p.status],
      String(p.progress),
      String(p.realisasi),
      String(p.anggaranTotal),
      p.mulai ?? '-',
      p.target,
    ]);
    exportToCsv('data-proyek.csv', headers, rows);
  }, [proyek]);

  const updateTahapan = (index: number, field: keyof ITahapan, value: string | number) => {
    setForm((f) => {
      const tahapan = [...f.tahapan];
      tahapan[index] = { ...tahapan[index], [field]: value };
      return { ...f, tahapan };
    });
  };

  const addTahapan = () => {
    setForm((f) => ({
      ...f,
      tahapan: [...f.tahapan, { nama: '', progress: 0, status: 'belum' }],
    }));
  };

  const removeTahapan = (index: number) => {
    setForm((f) => ({
      ...f,
      tahapan: f.tahapan.filter((_, i) => i !== index),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Proyek</h1>
          <p className="text-gray-500 text-sm mt-0.5">Monitoring proyek pembangunan</p>
        </div>
        <button
          onClick={openTambah}
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          + Tambah
        </button>
      </div>

      {/* Search + Filter + Export */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari proyek (nama, lokasi)..."
            className="w-full border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
            >
              ✕
            </button>
          )}
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="semua">Semua Status</option>
          <option value="berjalan">Berjalan</option>
          <option value="rencana">Rencana</option>
          <option value="selesai">Selesai</option>
        </select>
        <button
          onClick={handleExport}
          disabled={proyek.length === 0}
          className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          📥 CSV
        </button>
      </div>

      {/* Proyek List */}
      <div className="space-y-4">
        {proyek?.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
            <p className="text-gray-400 text-sm">
              {search || statusFilter !== 'semua'
                ? 'Tidak ada proyek yang cocok'
                : 'Belum ada proyek'}
            </p>
          </div>
        )}
        {proyek?.map((p) => (
          <div
            key={p.id}
            className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 border-b border-gray-50">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900">{p.nama}</h3>
                  <p className="text-xs text-gray-400 mt-0.5">📍 {p.lokasi}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span
                    className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                      p.status === 'berjalan'
                        ? 'bg-primary-light text-primary'
                        : p.status === 'selesai'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {STATUS_LABELS[p.status]}
                  </span>
                  <button
                    onClick={() => openEdit(p)}
                    className="text-xs text-gray-400 hover:text-primary transition-colors"
                  >
                    edit
                  </button>
                  <button
                    onClick={() => handleDelete(p)}
                    className="text-xs text-gray-400 hover:text-danger transition-colors"
                  >
                    hapus
                  </button>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="px-4 py-3 bg-gray-50/50">
              <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                <span>Progress Keseluruhan</span>
                <span className="font-semibold text-gray-700">{p.progress}%</span>
              </div>
              <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${p.progress}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-1.5">
                <span>Realisasi: {formatRp(p.realisasi)}</span>
                <span>Anggaran: {formatRp(p.anggaranTotal)}</span>
              </div>
            </div>

            {/* Info */}
            <div className="px-4 py-3 grid grid-cols-2 gap-2 text-xs text-gray-500 border-t border-gray-50">
              <span>Mulai: {p.mulai ? formatTanggal(p.mulai) : '-'}</span>
              <span>Target: {formatTanggal(p.target)}</span>
            </div>

            {/* Tahapan */}
            <div className="px-4 pb-4 space-y-2">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Tahapan</p>
              {p.tahapan.map((t, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${
                      t.status === 'selesai'
                        ? 'bg-primary text-white'
                        : t.status === 'berjalan'
                        ? 'bg-amber-100 text-warning'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {t.status === 'selesai' ? '✓' : t.status === 'berjalan' ? '◐' : '○'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-700 font-medium">{t.nama}</span>
                      <span className="text-gray-400">{t.progress}%</span>
                    </div>
                    <div className="h-1 bg-gray-100 rounded-full mt-1 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          t.status === 'selesai' ? 'bg-primary' : 'bg-amber-400'
                        }`}
                        style={{ width: `${t.progress}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-xs text-gray-400 flex-shrink-0">{STATUS_TAHAPAN_LABELS[t.status]}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Confirm Delete */}
      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="Hapus Proyek"
        message={`Hapus proyek "${deleteTarget?.nama}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Modal */}
      <ModalForm
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingProyek(null); }}
        title={editingProyek ? 'Edit Proyek' : 'Tambah Proyek'}
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Nama Proyek</label>
            <input
              type="text"
              value={form.nama}
              onChange={(e) => setForm((f) => ({ ...f, nama: e.target.value }))}
              placeholder="Nama proyek..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Lokasi</label>
            <input
              type="text"
              value={form.lokasi}
              onChange={(e) => setForm((f) => ({ ...f, lokasi: e.target.value }))}
              placeholder="Lokasi proyek..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Anggaran Total (Rp)</label>
              <input
                type="number"
                value={form.anggaranTotal || ''}
                onChange={(e) => setForm((f) => ({ ...f, anggaranTotal: Number(e.target.value) }))}
                placeholder="0"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as IProyek['status'] }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Tanggal Mulai</label>
              <input
                type="date"
                value={form.mulai ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, mulai: e.target.value || null }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Target Selesai</label>
              <input
                type="date"
                value={form.target}
                onChange={(e) => setForm((f) => ({ ...f, target: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {/* Tahapan */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-700">Tahapan</label>
              <button
                onClick={addTahapan}
                className="text-xs text-primary hover:underline"
              >
                + Tambah tahapan
              </button>
            </div>
            <div className="space-y-2">
              {form.tahapan.map((t, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={t.nama}
                    onChange={(e) => updateTahapan(i, 'nama', e.target.value)}
                    placeholder="Nama tahapan..."
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <select
                    value={t.status}
                    onChange={(e) => updateTahapan(i, 'status', e.target.value)}
                    className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none"
                  >
                    {Object.entries(STATUS_TAHAPAN_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => removeTahapan(i)}
                    className="text-xs text-gray-400 hover:text-danger transition-colors flex-shrink-0"
                    title="Hapus tahapan"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-primary text-white py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Menyimpan...' : editingProyek ? 'Simpan Perubahan' : 'Simpan Proyek'}
          </button>
        </div>
      </ModalForm>
    </div>
  );
}
