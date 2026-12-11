// Fungsi murni untuk halaman Karyawan: saring, nilai unik, cek isian.
const norm = (s) => String(s ?? '').toLowerCase();

export function isoValid(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  const [y, m, d] = String(s).split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

// urut: 'nama' (A-Z), 'masuk' (tanggal awal masuk, paling lama dulu; yang belum diisi di bawah).
export function filterKaryawan(list, { q = '', unit = '', status = 'aktif', urut = 'nama' } = {}) {
  const t = norm(q).trim();
  return list
    .filter((k) => {
      if (unit && k.unit !== unit) return false;
      if (status === 'aktif' && k.aktif === 'N') return false;
      if (status === 'keluar' && k.aktif !== 'N') return false;
      if (t && !(norm(k.nama).includes(t) || String(k.nipy || '').includes(t) || norm(k.jabatan).includes(t))) return false;
      return true;
    })
    .sort((a, b) => {
      if (urut === 'masuk') {
        const x = a.tgl_mulai_tugas || '', y = b.tgl_mulai_tugas || '';
        if (x !== y) { if (!x) return 1; if (!y) return -1; return x.localeCompare(y); }
      }
      return a.nama.localeCompare(b.nama, 'id');
    });
}

export function nilaiUnik(list, kolom, bawaan = []) {
  const s = new Set(bawaan);
  list.forEach((k) => { const v = String(k[kolom] || '').trim(); if (v) s.add(v); });
  return [...s].sort((a, b) => a.localeCompare(b, 'id'));
}

// Balik daftar pesan untuk orang awam. Kosong = boleh disimpan.
export function validasiKaryawan(d, units) {
  const e = [];
  if (!String(d.nama || '').trim()) e.push('Nama wajib diisi.');
  if (!units.includes(d.unit)) e.push('Pilih unit.');
  if (d.tgl_lahir && !isoValid(d.tgl_lahir)) e.push('Tanggal lahir tidak valid.');
  if (d.tgl_mulai_tugas && !isoValid(d.tgl_mulai_tugas)) e.push('Tanggal mulai tugas tidak valid.');
  if (d.nipy && !/^\d+$/.test(String(d.nipy).trim())) e.push('NIPY hanya boleh angka.');
  return e;
}

export function nipyGanda(list, nipy, selfId = null) {
  const n = String(nipy || '').trim();
  if (!n) return null;
  return list.find((k) => k.id !== selfId && String(k.nipy || '').trim() === n) || null;
}

export const inisial = (nama) => {
  const p = String(nama).replace(/,.*$/, '').trim().split(/\s+/);
  return (((p[0] || '')[0] || '') + ((p[1] || '')[0] || '')).toUpperCase();
};
