'use client';

import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db';
import { formatRp, formatTanggal } from '@/lib/utils';
import ModalForm from '@/components/ModalForm';
import type { IDonatur, IDonasi } from '@/types';

type TabType = 'donatur' | 'donasi';

const KATEGORI_DONATUR: Record<IDonatur['kategori'], string> = {
  tetap: 'Tetap',
  insidentil: 'Insidentil',
  korporat: 'Korporat',
};

const emptyDonatur: Omit<IDonatur, 'id'> = {
  nama: '',
  telepon: '',
  alamat: '',
  kategori: 'tetap',
  createdAt: new Date().toISOString().slice(0, 10),
};

const emptyDonasi: Omit<IDonasi, 'id'> = {
  donaturId: 0,
  jumlah: 0,
  tanggal: new Date().toISOString().slice(0, 10),
  keterangan: '',
  status: 'diterima',
};

export default function DonaturPage() {
  const [tab, setTab] = useState<TabType>('donatur');
  const [donaturModal, setDonaturModal] = useState(false);
  const [donasiModal, setDonasiModal] = useState(false);
  const [donaturForm, setDonaturForm] = useState<Omit<IDonatur, 'id'>>(emptyDonatur);
  const [donasiForm, setDonasiForm] = useState<Omit<IDonasi, 'id'>>(emptyDonasi);
  const [saving, setSaving] = useState(false);

  const donatur = useLiveQuery(() => db.donatur.orderBy('nama').toArray(), []);
  const donasi = useLiveQuery(() => db.donasi.orderBy('tanggal').reverse().toArray(), []);

  const saveDonatur = async () => {
    if (!donaturForm.nama) return;
    setSaving(true);
    await db.donatur.add(donaturForm);
    setSaving(false);
    setDonaturModal(false);
    setDonaturForm(emptyDonatur);
  };

  const saveDonasi = async () => {
    if (!donasiForm.donaturId || donasiForm.jumlah <= 0) return;
    setSaving(true);
    await db.donasi.add(donasiForm);
    if (donasiForm.status === 'diterima') {
      await db.keuangan.add({
        jenis: 'masuk',
        kategori: 'donasi',
        jumlah: donasiForm.jumlah,
        tanggal: donasiForm.tanggal,
        keterangan: donasiForm.keterangan || 'Donasi',
        akun: 'Kas Utama',
      });
    }
    setSaving(false);
    setDonasiModal(false);
    setDonasiForm(emptyDonasi);
  };

  const getDonaturNama = (id: number) =>
    donatur?.find((d) => d.id === id)?.nama ?? 'Unknown';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Donatur & Donasi</h1>
          <p className="text-gray-500 text-sm mt-0.5">Data donatur dan riwayat donasi</p>
        </div>
        <button
          onClick={() => (tab === 'donatur' ? setDonaturModal(true) : setDonasiModal(true))}
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          + Tambah
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {(['donatur', 'donasi'] as TabType[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t === 'donatur' ? `Donatur (${donatur?.length ?? 0})` : `Donasi (${donasi?.length ?? 0})`}
          </button>
        ))}
      </div>

      {tab === 'donatur' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="divide-y divide-gray-50">
            {donatur?.length === 0 && (
              <p className="p-8 text-gray-400 text-sm text-center">Belum ada donatur</p>
            )}
            {donatur?.map((d) => (
              <div key={d.id} className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center text-primary font-bold flex-shrink-0">
                  {d.nama.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{d.nama}</p>
                  <p className="text-xs text-gray-400">{d.telepon} · {d.alamat}</p>
                </div>
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${
                    d.kategori === 'tetap'
                      ? 'bg-primary-light text-primary'
                      : d.kategori === 'korporat'
                      ? 'bg-purple-100 text-purple-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {KATEGORI_DONATUR[d.kategori]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'donasi' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="divide-y divide-gray-50">
            {donasi?.length === 0 && (
              <p className="p-8 text-gray-400 text-sm text-center">Belum ada donasi</p>
            )}
            {donasi?.map((d) => (
              <div key={d.id} className="p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">{getDonaturNama(d.donaturId)}</p>
                  <p className="text-xs text-gray-400">
                    {formatTanggal(d.tanggal)} · {d.keterangan}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold text-primary">{formatRp(d.jumlah)}</p>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      d.status === 'diterima' ? 'bg-primary-light text-primary' : 'bg-amber-100 text-warning'
                    }`}
                  >
                    {d.status === 'diterima' ? 'Diterima' : 'Janji'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Donatur */}
      <ModalForm isOpen={donaturModal} onClose={() => setDonaturModal(false)} title="Tambah Donatur">
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Nama Lengkap</label>
            <input
              type="text"
              value={donaturForm.nama}
              onChange={(e) => setDonaturForm((f) => ({ ...f, nama: e.target.value }))}
              placeholder="Nama donatur..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Nomor Telepon</label>
            <input
              type="tel"
              value={donaturForm.telepon}
              onChange={(e) => setDonaturForm((f) => ({ ...f, telepon: e.target.value }))}
              placeholder="08xx-xxxx-xxxx"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Alamat</label>
            <input
              type="text"
              value={donaturForm.alamat}
              onChange={(e) => setDonaturForm((f) => ({ ...f, alamat: e.target.value }))}
              placeholder="Kota, Kabupaten..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Kategori</label>
            <select
              value={donaturForm.kategori}
              onChange={(e) => setDonaturForm((f) => ({ ...f, kategori: e.target.value as IDonatur['kategori'] }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {Object.entries(KATEGORI_DONATUR).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <button
            onClick={saveDonatur}
            disabled={saving}
            className="w-full bg-primary text-white py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Menyimpan...' : 'Simpan Donatur'}
          </button>
        </div>
      </ModalForm>

      {/* Modal Donasi */}
      <ModalForm isOpen={donasiModal} onClose={() => setDonasiModal(false)} title="Catat Donasi">
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Donatur</label>
            <select
              value={donasiForm.donaturId}
              onChange={(e) => setDonasiForm((f) => ({ ...f, donaturId: Number(e.target.value) }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value={0}>-- Pilih Donatur --</option>
              {donatur?.map((d) => (
                <option key={d.id} value={d.id}>{d.nama}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Jumlah (Rp)</label>
            <input
              type="number"
              value={donasiForm.jumlah || ''}
              onChange={(e) => setDonasiForm((f) => ({ ...f, jumlah: Number(e.target.value) }))}
              placeholder="0"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Tanggal</label>
            <input
              type="date"
              value={donasiForm.tanggal}
              onChange={(e) => setDonasiForm((f) => ({ ...f, tanggal: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Keterangan</label>
            <input
              type="text"
              value={donasiForm.keterangan}
              onChange={(e) => setDonasiForm((f) => ({ ...f, keterangan: e.target.value }))}
              placeholder="Catatan donasi..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Status</label>
            <div className="flex gap-2">
              {(['diterima', 'janji'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setDonasiForm((f) => ({ ...f, status: s }))}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                    donasiForm.status === s
                      ? s === 'diterima'
                        ? 'bg-primary text-white border-primary'
                        : 'bg-warning text-white border-warning'
                      : 'bg-white text-gray-600 border-gray-200'
                  }`}
                >
                  {s === 'diterima' ? 'Diterima' : 'Janji'}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={saveDonasi}
            disabled={saving}
            className="w-full bg-primary text-white py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Menyimpan...' : 'Simpan Donasi'}
          </button>
        </div>
      </ModalForm>
    </div>
  );
}
