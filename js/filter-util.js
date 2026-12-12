// Fungsi murni untuk filter banyak pilihan dan urutan bertingkat (dipakai halaman SK dan Karyawan).
import { tahunSK } from './sk-util.js';

export const NAMA_BULAN = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// Nilai tiap SK untuk filter.
export const bulanSK = (r) => String(r.tgl_tetapkan || '').slice(5, 7);
export function tahunAjaranSK(r) {
  const y = Number(String(r.mulai || '').slice(0, 4)), m = Number(String(r.mulai || '').slice(5, 7));
  if (!y || !m) return '';
  const a = m >= 7 ? y : y - 1;
  return `${a}/${a + 1}`;
}

// pilih = { idFilter: [nilai, ...] }. Satu SK lolos bila, untuk tiap filter yang dipilih, salah satu nilainya cocok.
export function lolos(r, pilih, ambil, kecuali = '') {
  return Object.keys(pilih).every((id) => {
    if (id === kecuali || !pilih[id] || !pilih[id].length) return true;
    const v = ambil[id] ? ambil[id](r) : '';
    return pilih[id].includes(String(v));
  });
}
export const saring = (rows, pilih, ambil) => rows.filter((r) => lolos(r, pilih, ambil));

// Daftar pilihan untuk satu filter, lengkap dengan jumlah. Jumlah memperhitungkan filter lain,
// jadi pilihan yang akan menghasilkan daftar kosong terlihat n = 0.
export function opsi(rows, pilih, ambil, id, { label = (v) => v, urut = (a, b) => a.localeCompare(b, 'id', { numeric: true }) } = {}) {
  const hitung = new Map();
  rows.forEach((r) => {
    const v = String(ambil[id](r) ?? '').trim();
    if (!v) return;
    if (!hitung.has(v)) hitung.set(v, 0);
    if (lolos(r, pilih, ambil, id)) hitung.set(v, hitung.get(v) + 1);
  });
  (pilih[id] || []).forEach((v) => { if (!hitung.has(v)) hitung.set(v, 0); });
  return [...hitung.keys()].sort(urut).map((v) => ({ v, label: label(v), n: hitung.get(v), on: (pilih[id] || []).includes(v) }));
}

// Urutan bertingkat. kolom[k] = { ambil: (r) => nilai, tipe: 'teks'|'tanggal'|'angka' }.
// Nilai kosong selalu di bawah, apa pun arahnya.
export function urutBanyak(rows, tingkat, kolom) {
  const t = tingkat.filter((x) => x && kolom[x.k]);
  const salin = [...rows];
  if (!t.length) return salin;
  return salin.sort((a, b) => {
    for (const { k, d } of t) {
      const c = kolom[k];
      const x = c.ambil(a), y = c.ambil(b);
      const kx = x === '' || x == null, ky = y === '' || y == null;
      if (kx && ky) continue;
      if (kx) return 1;
      if (ky) return -1;
      let h;
      if (c.tipe === 'angka') h = Number(x) - Number(y);
      else if (c.tipe === 'tanggal') h = String(x).localeCompare(String(y));
      else h = String(x).localeCompare(String(y), 'id', { numeric: true });
      if (h) return d === 'desc' ? -h : h;
    }
    return 0;
  });
}

// ---- kolom urutan SK ----
const urutNomor = (r) => {
  const m = String(r.nomor || '').match(/^\d+\.\d+\.(\d+)\//), y = String(r.nomor || '').match(/(\d{4})$/);
  return m && y ? Number(y[1]) * 100000 + Number(m[1]) : '';
};
export const KOLOM_SK = {
  tgl_tetapkan: { label: 'Tanggal ditetapkan', tipe: 'tanggal', ambil: (r) => r.tgl_tetapkan || '' },
  mulai: { label: 'Tanggal mulai', tipe: 'tanggal', ambil: (r) => r.mulai || '' },
  akhir: { label: 'Tanggal berakhir', tipe: 'tanggal', ambil: (r) => r.akhir || '' },
  nomor: { label: 'Nomor SK', tipe: 'angka', ambil: urutNomor },
  nama: { label: 'Nama', tipe: 'teks', ambil: (r) => r.nama || '' },
  jabatan: { label: 'Jabatan', tipe: 'teks', ambil: (r) => r.jabatan || '' },
  unit: { label: 'Unit', tipe: 'teks', ambil: (r) => r.unit || '' },
};
export const URUT_SK_AWAL = [{ k: 'mulai', d: 'desc' }, { k: 'nama', d: 'asc' }];

// ---- kolom urutan karyawan ----
export const KOLOM_KARYAWAN = {
  masuk: { label: 'Tanggal awal masuk', tipe: 'tanggal', ambil: (k) => k.tgl_mulai_tugas || '' },
  nama: { label: 'Nama', tipe: 'teks', ambil: (k) => k.nama || '' },
  jabatan: { label: 'Jabatan', tipe: 'teks', ambil: (k) => k.jabatan || '' },
  unit: { label: 'Unit', tipe: 'teks', ambil: (k) => k.unit || '' },
  pendidikan: { label: 'Pendidikan', tipe: 'teks', ambil: (k) => k.pendidikan || '' },
};
export const URUT_KARYAWAN_AWAL = [{ k: 'nama', d: 'asc' }];

// Tulisan arah sesuai jenis kolom.
export const namaArah = (tipe, d) => (tipe === 'teks' ? (d === 'asc' ? 'A → Z' : 'Z → A') : tipe === 'angka' ? (d === 'asc' ? 'Kecil → Besar' : 'Besar → Kecil') : (d === 'asc' ? 'Lama → Baru' : 'Baru → Lama'));

// Rapikan urutan dari penyimpanan: buang kolom tak dikenal dan duplikat.
export function rapikanUrut(tingkat, kolom, awal) {
  const pakai = new Set(), out = [];
  (Array.isArray(tingkat) ? tingkat : []).forEach((x) => {
    if (x && kolom[x.k] && !pakai.has(x.k)) { pakai.add(x.k); out.push({ k: x.k, d: x.d === 'desc' ? 'desc' : 'asc' }); }
  });
  return out.length ? out.slice(0, 3) : awal.map((x) => ({ ...x }));
}

// Klik judul kolom: jadikan urutan pertama; klik lagi membalik arah. Tingkat lain bergeser ke bawah.
export function klikKolom(tingkat, k) {
  const sisa = tingkat.filter((x) => x.k !== k);
  const lama = tingkat.find((x) => x.k === k);
  const d = lama && tingkat[0].k === k ? (lama.d === 'asc' ? 'desc' : 'asc') : (lama ? lama.d : 'asc');
  return [{ k, d }, ...sisa].slice(0, 3);
}

export { tahunSK };
