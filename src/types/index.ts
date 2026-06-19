export interface IKeuangan {
  id?: number;
  jenis: 'masuk' | 'keluar';
  kategori: 'donasi' | 'pembangunan' | 'operasional' | 'dakwah';
  jumlah: number;
  tanggal: string;
  keterangan: string;
  akun: string;
}

export interface IDonatur {
  id?: number;
  nama: string;
  telepon: string;
  alamat: string;
  kategori: 'tetap' | 'insidentil' | 'korporat';
  createdAt: string;
}

export interface IDonasi {
  id?: number;
  donaturId: number;
  jumlah: number;
  tanggal: string;
  keterangan: string;
  status: 'diterima' | 'janji';
}

export interface ITahapan {
  nama: string;
  progress: number;
  status: 'selesai' | 'berjalan' | 'belum';
}

export interface IProyek {
  id?: number;
  nama: string;
  lokasi: string;
  anggaranTotal: number;
  realisasi: number;
  progress: number;
  status: 'berjalan' | 'rencana' | 'selesai';
  tahapan: ITahapan[];
  mulai: string | null;
  target: string;
}
