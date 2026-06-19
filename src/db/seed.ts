import { db } from './index';
import type { IDonatur, IDonasi, IKeuangan, IProyek } from '@/types';

export async function seedDatabase() {
  const donaturCount = await db.donatur.count();
  if (donaturCount > 0) return; // already seeded

  const donatur: Omit<IDonatur, 'id'>[] = [
    {
      nama: 'H. Muh. Ridwan Saleh',
      telepon: '081234567890',
      alamat: 'Towuti, Luwu Timur',
      kategori: 'tetap',
      createdAt: '2024-01-15',
    },
    {
      nama: 'Hj. Rahmawati Usman',
      telepon: '082345678901',
      alamat: 'Sorowako, Luwu Timur',
      kategori: 'tetap',
      createdAt: '2024-02-10',
    },
    {
      nama: 'PT. Nickel Resources Indonesia',
      telepon: '0411123456',
      alamat: 'Makassar, Sulawesi Selatan',
      kategori: 'korporat',
      createdAt: '2024-03-05',
    },
    {
      nama: 'Andi Burhanuddin',
      telepon: '085678901234',
      alamat: 'Malili, Luwu Timur',
      kategori: 'insidentil',
      createdAt: '2024-04-20',
    },
  ];

  const donaturIds = await db.donatur.bulkAdd(donatur, { allKeys: true });

  const donasi: Omit<IDonasi, 'id'>[] = [
    {
      donaturId: donaturIds[0] as number,
      jumlah: 5000000,
      tanggal: '2024-05-01',
      keterangan: 'Donasi rutin bulan Mei',
      status: 'diterima',
    },
    {
      donaturId: donaturIds[1] as number,
      jumlah: 3000000,
      tanggal: '2024-05-05',
      keterangan: 'Donasi pembangunan masjid',
      status: 'diterima',
    },
    {
      donaturId: donaturIds[2] as number,
      jumlah: 50000000,
      tanggal: '2024-05-10',
      keterangan: 'CSR Q2 2024',
      status: 'diterima',
    },
    {
      donaturId: donaturIds[3] as number,
      jumlah: 1000000,
      tanggal: '2024-05-15',
      keterangan: 'Donasi infaq Ramadhan',
      status: 'diterima',
    },
    {
      donaturId: donaturIds[0] as number,
      jumlah: 5000000,
      tanggal: '2024-06-01',
      keterangan: 'Donasi rutin bulan Juni',
      status: 'janji',
    },
  ];

  await db.donasi.bulkAdd(donasi);

  const keuangan: Omit<IKeuangan, 'id'>[] = [
    {
      jenis: 'masuk',
      kategori: 'donasi',
      jumlah: 5000000,
      tanggal: '2024-05-01',
      keterangan: 'Donasi rutin H. Ridwan',
      akun: 'Kas Utama',
    },
    {
      jenis: 'masuk',
      kategori: 'donasi',
      jumlah: 3000000,
      tanggal: '2024-05-05',
      keterangan: 'Donasi Hj. Rahmawati',
      akun: 'Kas Utama',
    },
    {
      jenis: 'masuk',
      kategori: 'donasi',
      jumlah: 50000000,
      tanggal: '2024-05-10',
      keterangan: 'CSR PT. Nickel Resources',
      akun: 'Rekening Bank',
    },
    {
      jenis: 'keluar',
      kategori: 'pembangunan',
      jumlah: 12000000,
      tanggal: '2024-05-12',
      keterangan: 'Pembelian material bangunan masjid',
      akun: 'Kas Utama',
    },
    {
      jenis: 'keluar',
      kategori: 'operasional',
      jumlah: 2500000,
      tanggal: '2024-05-20',
      keterangan: 'Biaya operasional yayasan bulan Mei',
      akun: 'Kas Utama',
    },
    {
      jenis: 'keluar',
      kategori: 'dakwah',
      jumlah: 1500000,
      tanggal: '2024-05-25',
      keterangan: 'Honor ustadz pengajian rutin',
      akun: 'Kas Utama',
    },
  ];

  await db.keuangan.bulkAdd(keuangan);

  const proyek: Omit<IProyek, 'id'>[] = [
    {
      nama: 'Masjid Askarul Quran',
      lokasi: 'Towuti, Luwu Timur',
      anggaranTotal: 500000000,
      realisasi: 70000000,
      progress: 14,
      status: 'berjalan',
      mulai: '2024-03-01',
      target: '2025-12-31',
      tahapan: [
        { nama: 'Perencanaan & Desain', progress: 100, status: 'selesai' },
        { nama: 'Pondasi & Struktur', progress: 40, status: 'berjalan' },
        { nama: 'Dinding & Atap', progress: 0, status: 'belum' },
        { nama: 'Interior & Finishing', progress: 0, status: 'belum' },
      ],
    },
    {
      nama: 'Gedung Asrama Santri',
      lokasi: 'Towuti, Luwu Timur',
      anggaranTotal: 300000000,
      realisasi: 0,
      progress: 0,
      status: 'rencana',
      mulai: null,
      target: '2026-06-30',
      tahapan: [
        { nama: 'Perencanaan & Desain', progress: 0, status: 'belum' },
        { nama: 'Perizinan', progress: 0, status: 'belum' },
        { nama: 'Konstruksi', progress: 0, status: 'belum' },
        { nama: 'Finishing', progress: 0, status: 'belum' },
      ],
    },
  ];

  await db.proyek.bulkAdd(proyek);
}
