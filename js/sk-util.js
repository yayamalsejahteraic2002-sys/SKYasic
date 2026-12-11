// Fungsi murni untuk halaman SK Kontrak (bisa dites tanpa browser).
import { isoValid } from './karyawan-util.js';

export const NAMA_STATUS = {
  DRAFT: ['info', 'Draft'],
  DATA_AWAL: ['warn', 'Data awal'],
  TERBIT: ['ok', 'Terbit'],
};
export const NAMA_JENIS = { GURU: 'Guru / Karyawan', KEPSEK: 'Kepala Sekolah', MANAGER: 'Manager Yayasan' };
export const JENIS_SK = ['GURU', 'KEPSEK', 'MANAGER'];
export const UNIT_YAYASAN = 'Yayasan';

// Satu halaman SK per jenis. id dipakai di alamat (#/sk-karyawan) dan menu.
export const HALAMAN_SK = {
  'sk-karyawan': { jenis: 'GURU', label: 'SK Karyawan', judul: 'SK Karyawan' },
  'sk-kepsek': { jenis: 'KEPSEK', label: 'SK Kepsek', judul: 'SK Kepala Sekolah' },
  'sk-manager': { jenis: 'MANAGER', label: 'SK Manager', judul: 'SK Manager' },
};

// Karyawan yang boleh dipilih untuk jenis SK ini: Manager = orang unit Yayasan, lainnya = semua unit sekolah.
export function karyawanUntukJenis(daftar, jenis) {
  return daftar.filter((k) => (jenis === 'MANAGER' ? k.unit === UNIT_YAYASAN : k.unit !== UNIT_YAYASAN));
}

// Tahun SK = tahun tanggal ditetapkan. Terbaru dulu.
export const tahunSK = (r) => String(r.tgl_tetapkan || '').slice(0, 4);
export function daftarTahun(rows) {
  return [...new Set(rows.map(tahunSK).filter(Boolean))].sort((a, b) => b.localeCompare(a));
}

// Tahun ajaran: 1 Juli tahun X sampai 30 Juni tahun X+1.
export function masaTahunAjaran(tahunMulai) {
  const y = Number(tahunMulai);
  return { mulai: `${y}-07-01`, akhir: `${y + 1}-06-30`, tgl_tetapkan: `${y}-07-01` };
}

// Tahun ajaran yang sedang berjalan atau akan dimulai (Jan-Jun = tahun lalu, Jul-Des = tahun ini).
export function tahunAjaranBerjalan(todayIso) {
  const y = Number(todayIso.slice(0, 4)), m = Number(todayIso.slice(5, 7));
  return m >= 7 ? y : y - 1;
}

const kunci = (s) => String(s || '').toLowerCase();

// Urut: terbaru dulu (mulai), lalu nama.
export function filterSK(rows, { q = '', status = '', unit = '', karyawanId = '', jenis = '', tahun = '' } = {}) {
  const k = kunci(q).trim();
  return rows
    .filter((r) => (!status || r.status === status)
      && (!unit || r.unit === unit)
      && (!jenis || r.jenis === jenis)
      && (!tahun || tahunSK(r) === String(tahun))
      && (!karyawanId || r.karyawan_id === karyawanId)
      && (!k || kunci(r.nama).includes(k) || kunci(r.nomor).includes(k) || kunci(r.jabatan).includes(k)))
    .sort((a, b) => String(b.mulai).localeCompare(String(a.mulai)) || String(a.nama).localeCompare(String(b.nama)));
}

export function hitungStatus(rows) {
  const h = { semua: rows.length, DRAFT: 0, DATA_AWAL: 0, TERBIT: 0 };
  rows.forEach((r) => { if (h[r.status] !== undefined) h[r.status]++; });
  return h;
}

// Kembalikan daftar pesan salah (kosong = aman).
export function validasiSK(d) {
  const e = [];
  if (!d.karyawan_id) e.push('Pilih karyawan.');
  if (!JENIS_SK.includes(d.jenis)) e.push('Pilih jenis SK.');
  if (!isoValid(d.mulai)) e.push('Isi tanggal mulai.');
  if (!isoValid(d.akhir)) e.push('Isi tanggal sampai.');
  if (isoValid(d.mulai) && isoValid(d.akhir) && d.mulai > d.akhir) e.push('Tanggal mulai harus sebelum tanggal sampai.');
  if (!isoValid(d.tgl_tetapkan)) e.push('Isi tanggal ditetapkan.');
  return e;
}

// Apakah SK ini bisa diubah oleh pengguna ini? (cermin aturan backend)
export function bolehUbah(sk, role) {
  if (sk.status === 'TERBIT') return false;
  if (role === 'SUPER') return true;
  return sk.status === 'DRAFT';
}

// Nama file saat simpan PDF: "nomor - nama".
export function namaBerkas(sk) {
  const bersih = (s) => String(s || '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim();
  return bersih(`${sk.nomor || 'DRAFT'} - ${sk.nama}`);
}

// Gabungkan settings dari server dengan bawaan agar template selalu lengkap.
export function gabungSettings(bawaan, dariServer = {}) {
  const s = { ...bawaan };
  for (const k of ['yayasan', 'ketua', 'ketua_daftar', 'memperhatikan_tentang', 'tembusan', 'mengingat', 'unit']) {
    if (dariServer[k] !== undefined && dariServer[k] !== null) {
      s[k] = (typeof bawaan[k] === 'object' && !Array.isArray(bawaan[k])) ? { ...bawaan[k], ...dariServer[k] } : dariServer[k];
    }
  }
  return s;
}
