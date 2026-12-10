// Hitungan untuk beranda. Murni fungsi, mudah dites.
const HARI = 86400000;
const utc = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };

export function selisihHari(dariIso, keIso) {
  return Math.round((utc(keIso) - utc(dariIso)) / HARI);
}

/**
 * karyawan: daftar karyawan (aktif 'Y'/'N')
 * kontrak : daftar SK { karyawan_id, akhir, status, tgl_tetapkan }
 * today   : 'YYYY-MM-DD'
 * Aturan "kontrak berlaku" untuk satu karyawan = SK bukan DRAFT dengan tanggal akhir paling akhir.
 */
export function hitungBeranda({ karyawan, kontrak, units, today, batasHari = 60 }) {
  const aktif = karyawan.filter((k) => k.aktif !== 'N');
  const perUnit = units.map((u) => ({ unit: u, aktif: aktif.filter((k) => k.unit === u).length, keluar: karyawan.filter((k) => k.unit === u && k.aktif === 'N').length }));

  const tahun = today.slice(0, 4);
  const status = { TERBIT: 0, DATA_AWAL: 0, DRAFT: 0 };
  kontrak.forEach((s) => { if (status[s.status] !== undefined) status[s.status]++; });
  const terbitTahunIni = kontrak.filter((s) => s.status === 'TERBIT' && String(s.tgl_tetapkan).startsWith(tahun)).length;

  const terakhir = new Map();
  kontrak.filter((s) => s.status !== 'DRAFT' && s.akhir).forEach((s) => {
    const cur = terakhir.get(s.karyawan_id);
    if (!cur || s.akhir > cur.akhir) terakhir.set(s.karyawan_id, s);
  });

  const perhatian = [];
  let tanpaSK = 0;
  aktif.forEach((k) => {
    const s = terakhir.get(k.id);
    if (!s) { tanpaSK++; perhatian.push({ id: k.id, nama: k.nama, unit: k.unit, akhir: '', sisa: null, jenis: 'tanpa' }); return; }
    const sisa = selisihHari(today, s.akhir);
    if (sisa < 0) perhatian.push({ id: k.id, nama: k.nama, unit: k.unit, akhir: s.akhir, sisa, jenis: 'berakhir' });
    else if (sisa <= batasHari) perhatian.push({ id: k.id, nama: k.nama, unit: k.unit, akhir: s.akhir, sisa, jenis: 'segera' });
  });
  const urut = { berakhir: 0, segera: 1, tanpa: 2 };
  perhatian.sort((a, b) => urut[a.jenis] - urut[b.jenis] || (a.sisa ?? 0) - (b.sisa ?? 0));

  return {
    aktif: aktif.length, keluar: karyawan.length - aktif.length, perUnit, status, terbitTahunIni, tanpaSK,
    segera: perhatian.filter((p) => p.jenis === 'segera').length,
    berakhir: perhatian.filter((p) => p.jenis === 'berakhir').length,
    perhatian,
  };
}

/**
 * Keadaan kontrak satu karyawan: SK bukan DRAFT dengan akhir paling akhir.
 * jenis: 'ok' | 'segera' | 'berakhir' | 'tanpa'
 */
export function statusKontrak(karyawanId, kontrak, today, batasHari = 60) {
  let s = null;
  kontrak.forEach((x) => { if (x.karyawan_id === karyawanId && x.status !== 'DRAFT' && x.akhir && (!s || x.akhir > s.akhir)) s = x; });
  if (!s) return { jenis: 'tanpa', akhir: '', sisa: null };
  const sisa = selisihHari(today, s.akhir);
  return { jenis: sisa < 0 ? 'berakhir' : sisa <= batasHari ? 'segera' : 'ok', akhir: s.akhir, sisa };
}
