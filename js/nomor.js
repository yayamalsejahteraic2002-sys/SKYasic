// Aturan nomor SK. Murni fungsi, tanpa DOM. Dipakai di browser dan di Apps Script.
// Contoh: 01.01.064/SK/YASIC/XII/2026

export const ROMAWI = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

// jenis SK -> kode di nomor
export const KODE_JENIS = { GURU: 'SK', KEPSEK: 'SK-KEPSEK', MANAGER: 'SK-MANAGER' };

export const DEFAULT_NOMOR = { prefix: '01.01', singkatan: 'YASIC' };

export function keCounterKey(jenis, tahun) {
  return `${jenis}|${tahun}`;
}

export function formatNomor({ jenis, urut, bulan, tahun, romawi = true }, cfg = DEFAULT_NOMOR) {
  if (!KODE_JENIS[jenis]) throw new Error('Jenis SK tidak dikenal: ' + jenis);
  if (!Number.isInteger(urut) || urut < 1) throw new Error('Urut harus angka >= 1');
  if (!Number.isInteger(bulan) || bulan < 1 || bulan > 12) throw new Error('Bulan harus 1-12');
  const b = romawi ? ROMAWI[bulan] : String(bulan);
  return `${cfg.prefix}.${String(urut).padStart(3, '0')}/${KODE_JENIS[jenis]}/${cfg.singkatan}/${b}/${tahun}`;
}

// Baca nomor lama (romawi atau angka). Balik null kalau bentuknya lain.
export function parseNomor(teks) {
  if (!teks) return null;
  const s = String(teks).replace(/^\s*Nomor\s*:\s*/i, '').trim();
  const m = s.match(/^(\d\d\.\d\d)\.(\d+)\/(SK(?:-KEPSEK|-MANAGER)?)\/([A-Z]+)\/([IVX]+|\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const jenis = m[3] === 'SK-KEPSEK' ? 'KEPSEK' : m[3] === 'SK-MANAGER' ? 'MANAGER' : 'GURU';
  const bulan = /^\d+$/.test(m[5]) ? Number(m[5]) : ROMAWI.indexOf(m[5]);
  if (bulan < 1 || bulan > 12) return null;
  return { prefix: m[1], urut: Number(m[2]), jenis, singkatan: m[4], bulan, tahun: Number(m[6]), romawi: !/^\d+$/.test(m[5]) };
}

/**
 * Nomor urut berikutnya.
 * records  : daftar SK. Tiap item { nomor, status } status = 'TERBIT' | 'DATA_AWAL'
 * counters : pengaturan admin utama { "GURU|2026": 63 } = nomor terakhir terpakai
 * Aturan: SK 'DATA_AWAL' tidak ikut dihitung. Kalau counter belum diatur, balik error
 * supaya aplikasi tanya admin dulu (kecuali MANAGER yang mulai dari 0).
 */
export function nomorBerikutnya({ jenis, tahun, records, counters }) {
  const key = keCounterKey(jenis, tahun);
  // SK Manager baru ada sejak aplikasi ini, jadi mulai dari 001 tanpa perlu diatur dulu.
  if (!(key in counters) && jenis !== 'MANAGER') return { ok: false, error: 'COUNTER_BELUM_DIATUR', key };
  let terakhir = key in counters ? counters[key] : 0;
  for (const r of records) {
    if (r.status !== 'TERBIT') continue;
    const p = parseNomor(r.nomor);
    if (p && p.jenis === jenis && p.tahun === tahun && p.urut > terakhir) terakhir = p.urut;
  }
  return { ok: true, urut: terakhir + 1 };
}

// Nomor tidak boleh ganda. selfId = id SK yang sedang diedit (diabaikan).
export function nomorTerpakai(nomor, records, selfId = null) {
  const p = parseNomor(nomor);
  if (!p) return false;
  return records.some((r) => {
    if (r.id === selfId) return false;
    const q = parseNomor(r.nomor);
    return q && q.jenis === p.jenis && q.tahun === p.tahun && q.urut === p.urut && q.prefix === p.prefix;
  });
}
