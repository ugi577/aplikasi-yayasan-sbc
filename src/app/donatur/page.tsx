'use client';

import { useState, useMemo, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db';
import { formatRp, formatTanggal, exportToCsv } from '@/lib/utils';
import ModalForm from '@/components/ModalForm';
import ConfirmDialog from '@/components/ConfirmDialog';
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
  const [editingDonatur, setEditingDonatur] = useState<IDonatur | null>(null);
  const [editingDonasi, setEditingDonasi] = useState<IDonasi | null>(null);
  const [donaturForm, setDonaturForm] = useState<Omit<IDonatur, 'id'>>(emptyDonatur);
  const [donasiForm, setDonasiForm] = useState<Omit<IDonasi, 'id'>>(emptyDonasi);
  const [saving, setSaving] = useState(false);
  const [deleteDonaturTarget, setDeleteDonaturTarget] = useState<IDonatur | null>(null);
  const [deleteDonasiTarget, setDeleteDonasiTarget] = useState<IDonasi | null>(null);

  // Search / filter
  const [donaturSearch, setDonaturSearch] = useState('');
  const [donasiSearch, setDonasiSearch] = useState('');
  const [donasiStatusFilter, setDonasiStatusFilter] = useState<'semua' | 'diterima' | 'janji'>('semua');

  const donaturAll = useLiveQuery(() => db.donatur.orderBy('nama').toArray(), []);
  const donasiAll = useLiveQuery(() => db.donasi.orderBy('tanggal').reverse().toArray(), []);

  const donatur = useMemo(
    () =>
      donaturAll?.filter(
        (d) =>
          !donaturSearch ||
          d.nama.toLowerCase().includes(donaturSearch.toLowerCase()) ||
          d.telepon.includes(donaturSearch) ||
          d.alamat.toLowerCase().includes(donaturSearch.toLowerCase())
      ) ?? [],
    [donaturAll, donaturSearch]
  );

  const donasi = useMemo(() => {
    let list = donasiAll ?? [];
    if (donasiStatusFilter !== 'semua') {
      list = list.filter((d) => d.status === donasiStatusFilter);
    }
    if (donasiSearch) {
      const q = donasiSearch.toLowerCase();
      list = list.filter(
        (d) =>
          getDonaturNama(d.donaturId).toLowerCase().includes(q) ||
          d.keterangan.toLowerCase().includes(q)
      );
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [donasiAll, donasiStatusFilter, donasiSearch, donaturAll]);

  const openTambahDonatur = () => {
    setEditingDonatur(null);
    setDonaturForm(emptyDonatur);
    setDonaturModal(true);
  };

  const openEditDonatur = (d: IDonatur) => {
    setEditingDonatur(d);
    setDonaturForm({
      nama: d.nama,
      telepon: d.telepon,
      alamat: d.alamat,
      kategori: d.kategori,
      createdAt: d.createdAt,
    });
    setDonaturModal(true);
  };

  const saveDonatur = async () => {
    if (!donaturForm.nama) return;
    setSaving(true);
    if (editingDonatur?.id !== undefined) {
      await db.donatur.update(editingDonatur.id, donaturForm);
    } else {
      await db.donatur.add(donaturForm);
    }
    setSaving(false);
    setDonaturModal(false);
    setEditingDonatur(null);
    setDonaturForm(emptyDonatur);
  };

  const deleteDonatur = (d: IDonatur) => {
    setDeleteDonaturTarget(d);
  };

  const confirmDeleteDonatur = async () => {
    if (!deleteDonaturTarget?.id) return;
    await db.donatur.delete(deleteDonaturTarget.id);
    setDeleteDonaturTarget(null);
  };

  const openTambahDonasi = () => {
    setEditingDonasi(null);
    setDonasiForm(emptyDonasi);
    setDonasiModal(true);
  };

  const openEditDonasi = (d: IDonasi) => {
    setEditingDonasi(d);
    setDonasiForm({
      donaturId: d.donaturId,
      jumlah: d.jumlah,
      tanggal: d.tanggal,
      keterangan: d.keterangan,
      status: d.status,
    });
    setDonasiModal(true);
  };

  const saveDonasi = async () => {
    if (!donasiForm.donaturId || donasiForm.jumlah <= 0) return;
    setSaving(true);

    const wasDiterima = editingDonasi?.status === 'diterima';
    const nowDiterima = donasiForm.status === 'diterima';

    if (editingDonasi?.id !== undefined) {
      await db.donasi.update(editingDonasi.id, donasiForm);
      // If changed from janji → diterima, create keuangan entry
      if (!wasDiterima && nowDiterima) {
        await db.keuangan.add({
          jenis: 'masuk',
          kategori: 'donasi',
          jumlah: donasiForm.jumlah,
          tanggal: donasiForm.tanggal,
          keterangan: donasiForm.keterangan || 'Donasi',
          akun: 'Kas Utama',
        });
      }
    } else {
      await db.donasi.add(donasiForm);
      if (nowDiterima) {
        await db.keuangan.add({
          jenis: 'masuk',
          kategori: 'donasi',
          jumlah: donasiForm.jumlah,
          tanggal: donasiForm.tanggal,
          keterangan: donasiForm.keterangan || 'Donasi',
          akun: 'Kas Utama',
        });
      }
    }
    setSaving(false);
    setDonasiModal(false);
    setEditingDonasi(null);
    setDonasiForm(emptyDonasi);
  };

  const deleteDonasi = (d: IDonasi) => {
    setDeleteDonasiTarget(d);
  };

  const confirmDeleteDonasi = async () => {
    if (!deleteDonasiTarget?.id) return;
    await db.donasi.delete(deleteDonasiTarget.id);
    setDeleteDonasiTarget(null);
  };

  const getDonaturNama = (id: number) =>
    donaturAll?.find((d) => d.id === id)?.nama ?? 'Unknown';

  const handleExportDonatur = useCallback(() => {
    const headers = ['Nama', 'Telepon', 'Alamat', 'Kategori', 'Terdaftar'];
    const rows = donatur.map((d) => [
      d.nama,
      d.telepon,
      d.alamat,
      KATEGORI_DONATUR[d.kategori],
      formatTanggal(d.createdAt),
    ]);
    exportToCsv('data-donatur.csv', headers, rows);
  }, [donatur]);

  const handleExportDonasi = useCallback(() => {
    const headers = ['Donatur', 'Jumlah', 'Tanggal', 'Keterangan', 'Status'];
    const rows = donasi.map((d) => [
      getDonaturNama(d.donaturId),
      String(d.jumlah),
      d.tanggal,
      d.keterangan,
      d.status === 'diterima' ? 'Diterima' : 'Janji',
    ]);
    exportToCsv('data-donasi.csv', headers, rows);
  }, [donasi, donaturAll]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Donatur & Donasi</h1>
          <p className="text-gray-500 text-sm mt-0.5">Data donatur dan riwayat donasi</p>
        </div>
        <button
          onClick={() => (tab === 'donatur' ? openTambahDonatur() : openTambahDonasi())}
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
        <>
          {/* Search + Export */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={donaturSearch}
                onChange={(e) => setDonaturSearch(e.target.value)}
                placeholder="Cari donatur (nama, telepon, alamat)..."
                className="w-full border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
              {donaturSearch && (
                <button
                  onClick={() => setDonaturSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                >
                  ✕
                </button>
              )}
            </div>
            <button
              onClick={handleExportDonatur}
              disabled={donatur.length === 0}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              📥 CSV
            </button>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="divide-y divide-gray-50">
              {donatur?.length === 0 && (
                <p className="p-8 text-gray-400 text-sm text-center">
                  {donaturSearch ? 'Tidak ada donatur yang cocok' : 'Belum ada donatur'}
                </p>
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
                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => openEditDonatur(d)}
                      className="text-xs text-gray-400 hover:text-primary transition-colors"
                    >
                      edit
                    </button>
                    <button
                      onClick={() => deleteDonatur(d)}
                      className="text-xs text-gray-400 hover:text-danger transition-colors"
                    >
                      hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {tab === 'donasi' && (
        <>
          {/* Search + Filter + Export */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={donasiSearch}
                onChange={(e) => setDonasiSearch(e.target.value)}
                placeholder="Cari donasi (donatur, keterangan)..."
                className="w-full border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
              {donasiSearch && (
                <button
                  onClick={() => setDonasiSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                >
                  ✕
                </button>
              )}
            </div>
            <select
              value={donasiStatusFilter}
              onChange={(e) => setDonasiStatusFilter(e.target.value as typeof donasiStatusFilter)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="semua">Semua Status</option>
              <option value="diterima">Diterima</option>
              <option value="janji">Janji</option>
            </select>
            <button
              onClick={handleExportDonasi}
              disabled={donasi.length === 0}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              📥 CSV
            </button>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="divide-y divide-gray-50">
              {donasi?.length === 0 && (
                <p className="p-8 text-gray-400 text-sm text-center">
                  {donasiSearch || donasiStatusFilter !== 'semua'
                    ? 'Tidak ada donasi yang cocok'
                    : 'Belum ada donasi'}
                </p>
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
                  <div className="flex gap-2 flex-shrink-0 ml-1">
                    <button
                      onClick={() => openEditDonasi(d)}
                      className="text-xs text-gray-400 hover:text-primary transition-colors"
                    >
                      edit
                    </button>
                    <button
                      onClick={() => deleteDonasi(d)}
                      className="text-xs text-gray-400 hover:text-danger transition-colors"
                    >
                      hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Modal Donatur */}
      <ModalForm
        isOpen={donaturModal}
        onClose={() => { setDonaturModal(false); setEditingDonatur(null); }}
        title={editingDonatur ? 'Edit Donatur' : 'Tambah Donatur'}
      >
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
            {saving ? 'Menyimpan...' : editingDonatur ? 'Simpan Perubahan' : 'Simpan Donatur'}
          </button>
        </div>
      </ModalForm>

      {/* Modal Donasi */}
      <ModalForm
        isOpen={donasiModal}
        onClose={() => { setDonasiModal(false); setEditingDonasi(null); }}
        title={editingDonasi ? 'Edit Donasi' : 'Catat Donasi'}
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-700 block mb-1">Donatur</label>
            <select
              value={donasiForm.donaturId}
              onChange={(e) => setDonasiForm((f) => ({ ...f, donaturId: Number(e.target.value) }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value={0}>-- Pilih Donatur --</option>
              {donaturAll?.map((d) => (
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
            {saving ? 'Menyimpan...' : editingDonasi ? 'Simpan Perubahan' : 'Simpan Donasi'}
          </button>
        </div>
      </ModalForm>

      {/* Confirm Delete Donatur */}
      <ConfirmDialog
        isOpen={deleteDonaturTarget !== null}
        title="Hapus Donatur"
        message={`Hapus donatur "${deleteDonaturTarget?.nama}"?\nDonasi yang terkait tidak akan otomatis terhapus.`}
        onConfirm={confirmDeleteDonatur}
        onCancel={() => setDeleteDonaturTarget(null)}
      />

      {/* Confirm Delete Donasi */}
      <ConfirmDialog
        isOpen={deleteDonasiTarget !== null}
        title="Hapus Donasi"
        message={`Hapus donasi dari "${deleteDonasiTarget ? getDonaturNama(deleteDonasiTarget.donaturId) : ''}"?${deleteDonasiTarget?.status === 'diterima' ? '\n\n⚠ Donasi ini berstatus "Diterima" — entri keuangan terkait tidak otomatis terhapus. Hapus manual di menu Keuangan bila perlu.' : ''}`}
        onConfirm={confirmDeleteDonasi}
        onCancel={() => setDeleteDonasiTarget(null)}
      />
    </div>
  );
}
