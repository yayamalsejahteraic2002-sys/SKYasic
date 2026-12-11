// Fungsi murni untuk halaman admin (persetujuan, pengaturan, riwayat).
export const NAMA_PENGGUNA = {
  PENDING: ['warn', 'Menunggu'], APPROVED: ['ok', 'Aktif'], REJECTED: ['bad', 'Ditolak'], DISABLED: ['mute', 'Nonaktif'],
};

export function kelompokPengguna(users) {
  const u = users.filter((x) => x.role !== 'SUPER');
  const urut = (a, b) => String(a.nama || a.email).localeCompare(String(b.nama || b.email));
  return {
    menunggu: u.filter((x) => x.status === 'PENDING').sort(urut),
    aktif: u.filter((x) => x.status === 'APPROVED').sort(urut),
    lain: u.filter((x) => x.status === 'REJECTED' || x.status === 'DISABLED').sort(urut),
  };
}
export const unitDari = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

// ---- counter nomor ----
export function daftarCounter(counters = {}) {
  return Object.entries(counters)
    .map(([k, v]) => { const [jenis, tahun] = k.split('|'); return { key: k, jenis, tahun: Number(tahun), nilai: v }; })
    .sort((a, b) => b.tahun - a.tahun || a.jenis.localeCompare(b.jenis));
}
export function cekCounter(jenis, tahun, nilai) {
  if (!['GURU', 'KEPSEK', 'MANAGER'].includes(jenis)) return 'Pilih jenis SK.';
  if (!Number.isInteger(Number(tahun)) || Number(tahun) < 2000 || Number(tahun) > 2100) return 'Tahun tidak masuk akal.';
  if (String(nilai).trim() === '' || !Number.isInteger(Number(nilai)) || Number(nilai) < 0) return 'Nomor terakhir harus angka bulat, mulai dari 0.';
  return '';
}

export function cekNomorFormat(prefix, singkatan) {
  if (!/^[0-9.]{1,12}$/.test(prefix)) return 'Awalan nomor hanya angka dan titik, contoh 01.01.';
  if (!/^[A-Za-z0-9-]{1,20}$/.test(singkatan)) return 'Singkatan hanya huruf dan angka, contoh YASIC.';
  return '';
}

// Daftar ketua: tiap baris = nama, jabatan, nama berkas png di folder assets, tanggal mulai berlaku.
export function cekKetuaDaftar(list) {
  if (list.length > 30) return 'Terlalu banyak baris ketua (maksimal 30).';
  const iso = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(t));
  for (let i = 0; i < list.length; i++) {
    const k = list[i], n = i + 1;
    if (!k.nama) return `Ketua baris ${n}: isi nama.`;
    if (!k.jabatan) return `Ketua baris ${n}: isi jabatan.`;
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,59}\.png$/.test(k.ttd)) return `Ketua baris ${n}: nama berkas harus berakhir .png, tanpa spasi. Contoh: ttd-2027.png`;
    if (!iso(k.mulai)) return `Ketua baris ${n}: isi tanggal mulai berlaku.`;
  }
  if (new Set(list.map((k) => k.mulai)).size !== list.length) return 'Dua ketua tidak boleh punya tanggal mulai yang sama.';
  return '';
}

export const barisDariTeks = (t) => String(t || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);

export function cekUnitBaru(nama, ada) {
  const n = nama.trim();
  if (!n) return 'Isi nama unit.';
  if (n.length > 30 || /[,|]/.test(n)) return 'Nama unit maksimal 30 huruf, tanpa koma.';
  if (ada.some((u) => u.toLowerCase() === n.toLowerCase())) return 'Unit sudah ada.';
  return '';
}

// ---- riwayat ----
const LABEL_AKSI = {
  'user.daftar': ['Admin', 'Mendaftar sebagai admin'],
  'user.ubah': ['Admin', 'Mengubah akses admin'],
  'karyawan.tambah': ['Karyawan', 'Menambah karyawan'],
  'karyawan.ubah': ['Karyawan', 'Mengubah data karyawan'],
  'kontrak.tambah': ['SK', 'Membuat SK'],
  'kontrak.ubah': ['SK', 'Mengubah SK'],
  'kontrak.terbit': ['SK', 'Menerbitkan SK'],
  'setting.ubah': ['Pengaturan', 'Mengubah pengaturan'],
};
export const KELOMPOK_LOG = ['SK', 'Karyawan', 'Admin', 'Pengaturan'];
export const kelompokAksi = (a) => (LABEL_AKSI[a] ? LABEL_AKSI[a][0] : 'Lainnya');
export const labelAksi = (a) => (LABEL_AKSI[a] ? LABEL_AKSI[a][1] : a);

const NAMA_SETTING = { counters: 'nomor terakhir', units: 'daftar unit', unit: 'nama unit', nomor: 'format nomor', yayasan: 'data kop', ketua: 'ketua yayasan', memperhatikan_tentang: 'teks Memperhatikan', tembusan: 'tembusan', mengingat: 'daftar Mengingat' };
export function ringkasLog(r) {
  let d = {};
  try { d = r.detail ? JSON.parse(r.detail) : {}; } catch (e) { return ''; }
  if (r.aksi === 'kontrak.terbit') return d.nomor || '';
  if (r.aksi === 'kontrak.tambah' || r.aksi === 'kontrak.ubah') return [d.nama, d.status].filter(Boolean).join(', ');
  if (r.aksi.startsWith('karyawan.')) return d.nama || '';
  if (r.aksi === 'user.ubah') return `${d.status || ''}${d.units && d.units.length ? ': ' + d.units.join(', ') : ''}`;
  if (r.aksi === 'user.daftar') return d.status || '';
  if (r.aksi === 'setting.ubah') return NAMA_SETTING[r.target] || r.target;
  return '';
}
export function filterLog(rows, { q = '', kelompok = '' } = {}) {
  const k = q.toLowerCase().trim();
  return rows.filter((r) => (!kelompok || kelompokAksi(r.aksi) === kelompok)
    && (!k || [r.email, r.target, labelAksi(r.aksi), ringkasLog(r)].some((x) => String(x || '').toLowerCase().includes(k))));
}
// '2026-12-09T09:30:00.000Z' -> '9 Des 2026, 17.30' (WITA)
export function waktuWita(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso || '');
  const f = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Makassar', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
  return f.replace(' pukul ', ', ');
}
