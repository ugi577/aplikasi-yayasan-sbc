'use client';

import { useState } from 'react';
import { db } from '@/db';
import type { IKeuangan } from '@/types';

export const KATEGORI_LABELS: Record<IKeuangan['kategori'], string> = {
  donasi: 'Donasi',
  pembangunan: 'Pembangunan',
  operasional: 'Operasional',
  dakwah: 'Dakwah',
};

export const KATEGORI_BADGE: Record<IKeuangan['kategori'], string> = {
  donasi: 'bg-emerald-100 text-emerald-700',
  pembangunan: 'bg-blue-100 text-blue-700',
  operasional: 'bg-amber-100 text-amber-700',
  dakwah: 'bg-purple-100 text-purple-700',
};

const AKUN_OPTIONS = ['BRI Yayasan', 'Kas Kecil', 'Kas Utama', 'Rekening Bank'];

type FormErrors = Partial<Record<'jumlah' | 'keterangan', string>>;

interface Props {
  editData?: IKeuangan;
  onClose: () => void;
}

export default function TransaksiForm({ editData, onClose }: Props) {
  const today = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState<Omit<IKeuangan, 'id'>>({
    jenis: editData?.jenis ?? 'masuk',
    kategori: editData?.kategori ?? 'donasi',
    jumlah: editData?.jumlah ?? 0,
    tanggal: editData?.tanggal ?? today,
    keterangan: editData?.keterangan ?? '',
    akun: editData?.akun ?? 'BRI Yayasan',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const validate = (): boolean => {
    const e: FormErrors = {};
    if (form.jumlah <= 0) e.jumlah = 'Jumlah harus lebih dari 0';
    if (!form.keterangan.trim()) e.keterangan = 'Keterangan wajib diisi';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    if (editData?.id !== undefined) {
      await db.keuangan.update(editData.id, form);
    } else {
      await db.keuangan.add(form);
    }
    setSaving(false);
    onClose();
  };

  const inputClass = (hasError?: boolean) =>
    `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 ${
      hasError ? 'border-danger' : 'border-gray-200'
    }`;

  return (
    <div className="space-y-4">
      {/* Jenis */}
      <div>
        <label className="text-xs font-medium text-gray-700 block mb-1">Jenis Transaksi</label>
        <div className="flex gap-2">
          {(['masuk', 'keluar'] as const).map((j) => (
            <button
              key={j}
              onClick={() => set('jenis', j)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                form.jenis === j
                  ? j === 'masuk'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-danger text-white border-danger'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {j === 'masuk' ? '⬆️ Masuk' : '⬇️ Keluar'}
            </button>
          ))}
        </div>
      </div>

      {/* Kategori */}
      <div>
        <label className="text-xs font-medium text-gray-700 block mb-1">Kategori</label>
        <select
          value={form.kategori}
          onChange={(e) => set('kategori', e.target.value as IKeuangan['kategori'])}
          className={inputClass()}
        >
          {Object.entries(KATEGORI_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {/* Jumlah */}
      <div>
        <label className="text-xs font-medium text-gray-700 block mb-1">Jumlah (Rp)</label>
        <input
          type="number"
          min="0"
          value={form.jumlah || ''}
          onChange={(e) => set('jumlah', Number(e.target.value))}
          placeholder="0"
          className={inputClass(!!errors.jumlah)}
        />
        {errors.jumlah && <p className="text-xs text-danger mt-1">{errors.jumlah}</p>}
      </div>

      {/* Tanggal */}
      <div>
        <label className="text-xs font-medium text-gray-700 block mb-1">Tanggal</label>
        <input
          type="date"
          value={form.tanggal}
          onChange={(e) => set('tanggal', e.target.value)}
          className={inputClass()}
        />
      </div>

      {/* Keterangan */}
      <div>
        <label className="text-xs font-medium text-gray-700 block mb-1">Keterangan</label>
        <input
          type="text"
          value={form.keterangan}
          onChange={(e) => set('keterangan', e.target.value)}
          placeholder="Deskripsi transaksi..."
          className={inputClass(!!errors.keterangan)}
        />
        {errors.keterangan && <p className="text-xs text-danger mt-1">{errors.keterangan}</p>}
      </div>

      {/* Akun */}
      <div>
        <label className="text-xs font-medium text-gray-700 block mb-1">Akun</label>
        <select
          value={form.akun}
          onChange={(e) => set('akun', e.target.value)}
          className={inputClass()}
        >
          {AKUN_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full bg-primary text-white py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors mt-2"
      >
        {saving ? 'Menyimpan...' : editData ? 'Simpan Perubahan' : 'Simpan Transaksi'}
      </button>
    </div>
  );
}
