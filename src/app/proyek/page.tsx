'use client';

import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db';
import { formatRp, formatTanggal } from '@/lib/utils';
import ModalForm from '@/components/ModalForm';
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
  const [selectedProyek, setSelectedProyek] = useState<IProyek | null>(null);
  const [form, setForm] = useState<Omit<IProyek, 'id'>>(emptyProyek);
  const [saving, setSaving] = useState(false);

  const proyek = useLiveQuery(() => db.proyek.toArray(), []);

  const handleSave = async () => {
    if (!form.nama || !form.target) return;
    setSaving(true);
    await db.proyek.add(form);
    setSaving(false);
    setModalOpen(false);
    setForm(emptyProyek);
  };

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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Proyek</h1>
          <p className="text-gray-500 text-sm mt-0.5">Monitoring proyek pembangunan</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          + Tambah
        </button>
      </div>

      {/* Proyek List */}
      <div className="space-y-4">
        {proyek?.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
            <p className="text-gray-400 text-sm">Belum ada proyek</p>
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
                <div>
                  <h3 className="font-semibold text-gray-900">{p.nama}</h3>
                  <p className="text-xs text-gray-400 mt-0.5">📍 {p.lokasi}</p>
                </div>
                <span
                  className={`text-xs font-medium px-2.5 py-1 rounded-full flex-shrink-0 ${
                    p.status === 'berjalan'
                      ? 'bg-primary-light text-primary'
                      : p.status === 'selesai'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {STATUS_LABELS[p.status]}
                </span>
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

      {/* Modal */}
      <ModalForm isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Proyek">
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
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-primary text-white py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Menyimpan...' : 'Simpan Proyek'}
          </button>
        </div>
      </ModalForm>
    </div>
  );
}
