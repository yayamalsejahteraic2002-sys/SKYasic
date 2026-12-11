// Data CONTOH untuk mode demo. Semua nama dan angka karangan, bukan data yayasan.
import { hariIniWita } from './ui.js';

const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };

export function buatDemo() {
  const today = hariIniWita();
  const yr = today.slice(0, 4);
  const orang = [
    ['Rahmat Hidayat, S.Pd', 'SDIT', 'GURU KELAS'], ['Siti Aminah, S.Pd', 'SDIT', 'GURU KELAS'], ['Lukman Hakim', 'SDIT', 'GURU AL QUR\'AN'],
    ['Nur Aisyah, S.Pd', 'SDIT', 'TATA USAHA'], ['Fajar Pratama, S.Pd', 'SDIT', 'GURU PJOK'], ['Dewi Lestari, S.Pd', 'SDIT', 'GURU MATEMATIKA'],
    ['Hasan Basri, S.Ag', 'SMPIT', 'GURU PAI'], ['Maya Sari, S.Pd', 'SMPIT', 'GURU BAHASA INGGRIS'], ['Budi Santoso, S.Kom', 'SMPIT', 'GURU TIK'],
    ['Eka Wulandari, S.Pd', 'SMPIT', 'GURU IPA'], ['Yusuf Ramadhan', 'SMPIT', 'GENERAL SUPPORT'], ['Intan Permata, S.Pd', 'SMPIT', 'GURU BAHASA INDONESIA'],
    ['Ahmad Zaki, M.Pd', 'SMA IT', 'KEPALA SEKOLAH'], ['Rina Marlina, S.Pd', 'SMA IT', 'GURU BIOLOGI'], ['Taufik Hidayah, S.Si', 'SMA IT', 'GURU FISIKA'],
    ['Salsabila Putri, S.Pd', 'RAIT', 'GURU KELOMPOK A'], ['Mutiara Hasanah, S.Pd', 'RAIT', 'GURU KELOMPOK B'], ['Qonita Zahra', 'RAIT', 'PENDAMPING'],
    ['Wahyu Nugroho, S.Pd', 'SDIT', 'GURU SENI'], ['Linda Safitri, S.Pd', 'SMPIT', 'GURU IPS'], ['Dimas Anggara', 'SDIT', 'SATPAM'],
    ['Nabila Rahma, S.Pd', 'SMA IT', 'GURU SEJARAH'], ['Ilham Maulana, S.Pd', 'SMA IT', 'GURU EKONOMI'],
    ['Hendra Wijaya, S.E', 'Yayasan', 'MANAGER KEUANGAN'], ['Rosdiana Putri, S.Pd', 'Yayasan', 'MANAGER PENDIDIKAN'],
  ];
  const keluar = new Set([4, 10, 20]);
  const karyawan = orang.map(([nama, unit, jabatan], i) => ({
    id: 'K' + String(i + 1).padStart(3, '0'), nama, tempat_lahir: 'TENGGARONG', tgl_lahir: '1995-05-17', pendidikan: 'S1', nipy: String(1060000000 + i * 137),
    jabatan, unit, status_guru: i % 3 ? 'GURU TETAP YAYASAN' : 'GURU TIDAK TETAP YAYASAN', tgl_mulai_tugas: '2021-07-01',
    aktif: keluar.has(i) ? 'N' : 'Y', tgl_keluar: keluar.has(i) ? addDays(today, -120) : '',
  }));
  const akhirKhusus = { 1: addDays(today, 18), 2: addDays(today, 41), 5: addDays(today, 57), 8: addDays(today, -12), 15: addDays(today, 33), 17: addDays(today, -40) };
  const kontrak = [];
  let nomor = 0;
  karyawan.forEach((k, i) => {
    if (i === 19) return; // tanpa SK
    const akhir = akhirKhusus[i] || `${Number(yr) + 1}-06-30`;
    const draft = i === 21 || i === 22;
    if (!draft) nomor++;
    kontrak.push({
      id: 'S' + String(kontrak.length + 1).padStart(3, '0'), karyawan_id: k.id, nama: k.nama, jenis: k.unit === 'Yayasan' ? 'MANAGER' : i === 12 ? 'KEPSEK' : 'GURU',
      nomor: draft ? '' : `01.01.${String(nomor).padStart(3, '0')}/${k.unit === 'Yayasan' ? 'SK-MANAGER' : i === 12 ? 'SK-KEPSEK' : 'SK'}/YASIC/${i % 4 === 0 ? 'VII' : '7'}/${yr}`,
      urut: draft ? '' : nomor, tahun: draft ? '' : Number(yr), tgl_tetapkan: `${yr}-07-01`, mulai: `${yr}-07-01`, akhir, unit: k.unit, jabatan: k.jabatan,
      status: draft ? 'DRAFT' : (i % 5 === 0 ? 'DATA_AWAL' : 'TERBIT'),
    });
  });
  const users = [
    { email: 'ketua@contoh.id', nama: 'Ketua Yayasan', role: 'SUPER', status: 'APPROVED', units: '' },
    { email: 'admin.sd@contoh.id', nama: 'Admin SD', role: 'UNIT_ADMIN', status: 'APPROVED', units: 'SDIT' },
    { email: 'baru@contoh.id', nama: 'Admin Baru', role: 'UNIT_ADMIN', status: 'PENDING', units: '' },
    { email: 'baru2@contoh.id', nama: 'Staf TU', role: 'UNIT_ADMIN', status: 'PENDING', units: '' },
  ];
  return { today, karyawan, kontrak, users, counters: {}, pengaturan: {}, log: seedLog(), units: ['RAIT', 'SDIT', 'SMPIT', 'SMA IT', 'Yayasan'] };
}

function seedLog() {
  const t = (jam) => new Date(Date.UTC(2026, 11, 9, jam, 5)).toISOString();
  return [
    { waktu: t(1), email: 'admin.sd@contoh.id', aksi: 'user.daftar', target: 'admin.sd@contoh.id', detail: '{"status":"PENDING"}' },
    { waktu: t(2), email: 'ketua@contoh.id', aksi: 'user.ubah', target: 'admin.sd@contoh.id', detail: '{"status":"APPROVED","units":["SDIT"]}' },
    { waktu: t(3), email: 'admin.sd@contoh.id', aksi: 'kontrak.tambah', target: 'S004', detail: '{"nama":"Dewi Lestari, S.Pd","status":"DRAFT"}' },
    { waktu: t(5), email: 'ketua@contoh.id', aksi: 'kontrak.terbit', target: 'S003', detail: '{"nomor":"01.01.009/SK/YASIC/VII/2026"}' },
  ];
}

export const PERSONA = {
  super: { email: 'ketua@contoh.id', nama: 'Ketua Yayasan', role: 'SUPER', status: 'APPROVED', units: [] },
  sd: { email: 'admin.sd@contoh.id', nama: 'Admin SD', role: 'UNIT_ADMIN', status: 'APPROVED', units: ['SDIT'] },
  pending: { email: 'baru@contoh.id', nama: 'Admin Baru', role: 'UNIT_ADMIN', status: 'PENDING', units: [] },
};
