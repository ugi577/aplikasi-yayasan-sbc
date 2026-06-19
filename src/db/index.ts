import Dexie, { type Table } from 'dexie';
import type { IKeuangan, IDonatur, IDonasi, IProyek } from '@/types';

export class YayasanDatabase extends Dexie {
  keuangan!: Table<IKeuangan>;
  donatur!: Table<IDonatur>;
  donasi!: Table<IDonasi>;
  proyek!: Table<IProyek>;

  constructor() {
    super('YayasanSBC');

    this.version(1).stores({
      keuangan: '++id, jenis, kategori, jumlah, tanggal, keterangan, akun',
      donatur: '++id, nama, telepon, alamat, kategori, createdAt',
      donasi: '++id, donaturId, jumlah, tanggal, keterangan, status',
      proyek: '++id, nama, lokasi, anggaranTotal, realisasi, progress, status, mulai, target',
    });
  }
}

export const db = new YayasanDatabase();
