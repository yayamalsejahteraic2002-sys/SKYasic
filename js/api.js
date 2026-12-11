// Klien API. Mode asli: kirim ke Apps Script. Mode contoh: jawab dari data palsu di memori.
import { CONFIG } from './config.js';
import { getToken } from './auth.js';
import { buatDemo, PERSONA } from './demo-data.js';
import { formatNomor, parseNomor, nomorBerikutnya, nomorTerpakai } from './nomor.js';
import { validasiSK } from './sk-util.js';

export class ApiError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

export const modeContoh = () => !CONFIG.API_URL;

let demo = null;
const outK = (r) => (r.status === 'DRAFT' ? { ...r } : { ...r, kode_cek: r.id + '.DemoKode00' });
function demoCek(kode) {
  demo ||= buatDemo();
  const m = String(kode || '').match(/^(S\d{3,6})\.DemoKode00$/);
  const r = m && demo.kontrak.find((x) => x.id === m[1]);
  if (!r || r.status === 'DRAFT') throw new ApiError('TIDAK_ADA', 'Kode tidak dikenal');
  return { nomor: r.nomor, nama: r.nama, jabatan: r.jabatan, unit: r.unit, jenis: r.jenis, mulai: r.mulai, akhir: r.akhir, tgl_tetapkan: r.tgl_tetapkan, status: r.status };
}
function demoCall(action, payload, token) {
  demo ||= buatDemo();
  if (action === 'cek') return demoCek(payload.kode);
  const p = PERSONA[String(token).replace('demo:', '')];
  if (!p) throw new ApiError('TOKEN_TIDAK_VALID', 'Login tidak valid, coba masuk lagi');
  const aktif = p.status === 'APPROVED';
  const semua = demo.units;
  const boleh = !aktif ? [] : p.role === 'SUPER' ? semua : p.units;
  const scope = (rows) => rows.filter((r) => boleh.includes(r.unit));
  const pengaturan = () => ({
    units: semua, allowedUnits: boleh, nomor: { prefix: '01.01', singkatan: 'YASIC', romawi: true }, ...demo.pengaturan,
    ...(p.role === 'SUPER' ? { counters: demo.counters } : {}),
  });
  if (action === 'me') return { ...p, allowedUnits: boleh };
  if (!aktif) {
    if (action === 'boot') return { me: { ...p, allowedUnits: boleh } };
    throw new ApiError('BELUM_DISETUJUI', 'Tidak punya akses');
  }
  switch (action) {
    case 'boot': return {
      me: { ...p, allowedUnits: boleh }, settings: pengaturan(), karyawan: scope(demo.karyawan).map((x) => ({ ...x })), kontrak: scope(demo.kontrak).map(outK),
      ...(p.role === 'SUPER' ? { pending: demo.users.filter((u) => u.status === 'PENDING').length } : {}),
    };
    case 'settings.get': return pengaturan();
    case 'settings.set': {
      if (p.role !== 'SUPER') throw new ApiError('DILARANG', 'Hanya admin utama');
      const { key, value } = payload;
      if (key === 'counters') {
        Object.keys(value || {}).forEach((k) => { if (!/^(GURU|KEPSEK|MANAGER)\|\d{4}$/.test(k) || !Number.isInteger(value[k]) || value[k] < 0) throw new ApiError('DATA_SALAH', 'Counter salah: ' + k); });
        demo.counters = { ...(value || {}) };
      } else if (key === 'units') {
        if (!Array.isArray(value) || semua.some((u) => !value.includes(u))) throw new ApiError('DATA_SALAH', 'Unit tidak boleh dihapus');
        value.forEach((u) => { if (!semua.includes(u)) semua.push(u); });
      } else if (key === 'ketua_daftar') {
        if (!Array.isArray(value) || value.some((x) => !x || !String(x.nama || '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(x.mulai || '') || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,59}\.png$/i.test(x.ttd || ''))) throw new ApiError('DATA_SALAH', 'Daftar ketua salah');
        demo.pengaturan[key] = value;
      } else if (['unit', 'nomor', 'yayasan', 'ketua', 'memperhatikan_tentang', 'tembusan', 'mengingat'].includes(key)) {
        demo.pengaturan[key] = value;
      } else throw new ApiError('DATA_SALAH', 'Pengaturan tidak dikenal');
      demo.log.push({ waktu: new Date().toISOString(), email: p.email, aksi: 'setting.ubah', target: key, detail: '{}' });
      return true;
    }
    case 'users.update': {
      if (p.role !== 'SUPER') throw new ApiError('DILARANG', 'Tidak punya akses');
      const u = demo.users.find((x) => x.email === payload.email);
      if (!u) throw new ApiError('TIDAK_ADA', 'User tidak ditemukan');
      if (u.role === 'SUPER') throw new ApiError('DILARANG', 'Admin utama tidak bisa diubah');
      const status = payload.status || u.status;
      const units = payload.units !== undefined ? payload.units : String(u.units || '').split(',').filter(Boolean);
      if (status === 'APPROVED' && !units.length) throw new ApiError('DATA_SALAH', 'Pilih minimal satu unit sebelum menyetujui');
      u.status = status; u.units = units.join(',');
      demo.log.push({ waktu: new Date().toISOString(), email: p.email, aksi: 'user.ubah', target: u.email, detail: JSON.stringify({ status, units }) });
      return { ...u };
    }
    case 'log.list': if (p.role !== 'SUPER') throw new ApiError('DILARANG', 'Tidak punya akses'); return [...demo.log].reverse();
    case 'karyawan.list': return scope(demo.karyawan);
    case 'kontrak.list': return scope(demo.kontrak).map(outK);
    case 'karyawan.save': {
      const d = { ...(payload.data || {}) };
      if (p.role !== 'SUPER') { delete d.aktif; delete d.tgl_keluar; }
      if (!String(d.nama || '').trim()) throw new ApiError('DATA_SALAH', 'nama wajib');
      if (!semua.includes(d.unit)) throw new ApiError('DATA_SALAH', 'unit tidak dikenal');
      if (!boleh.includes(d.unit)) throw new ApiError('DILARANG', 'Bukan unit kamu');
      const lama = d.id ? demo.karyawan.find((x) => x.id === d.id) : null;
      if (d.id && !lama) throw new ApiError('TIDAK_ADA', 'Karyawan tidak ditemukan');
      if (lama && !boleh.includes(lama.unit)) throw new ApiError('DILARANG', 'Bukan unit kamu');
      if (lama) { Object.assign(lama, d); return { ...lama }; }
      const id = 'K' + String(demo.karyawan.length + 1).padStart(3, '0');
      const baru = { aktif: 'Y', tgl_keluar: '', ...d, id };
      demo.karyawan.push(baru);
      return { ...baru };
    }
    case 'kontrak.save': {
      const d = payload.data || {};
      const admin = p.role === 'SUPER';
      const old = d.id ? demo.kontrak.find((x) => x.id === d.id) : null;
      if (d.id && !old) throw new ApiError('TIDAK_ADA', 'SK tidak ditemukan');
      if (old) {
        if (!boleh.includes(old.unit)) throw new ApiError('DILARANG', 'Bukan unit kamu');
        if (old.status === 'TERBIT') throw new ApiError('SK_TERKUNCI', 'SK yang sudah terbit tidak bisa diubah');
        if (!admin && old.status !== 'DRAFT') throw new ApiError('SK_TERKUNCI', 'Hanya admin utama yang boleh ubah SK ini');
      }
      const rec = { ...(old || {}), ...d };
      const k = demo.karyawan.find((x) => x.id === rec.karyawan_id);
      if (!k) throw new ApiError('TIDAK_ADA', 'Karyawan tidak ditemukan');
      if (!boleh.includes(k.unit)) throw new ApiError('DILARANG', 'Bukan unit kamu');
      const err = validasiSK(rec);
      if (rec.jenis === 'MANAGER' && k.unit !== 'Yayasan') err.push('SK Manager hanya untuk karyawan unit Yayasan.');
      if (rec.jenis !== 'MANAGER' && k.unit === 'Yayasan') err.push('Karyawan unit Yayasan memakai SK Manager.');
      if (err.length) throw new ApiError('DATA_SALAH', err.join(' '));
      rec.nama = k.nama; rec.unit = k.unit; rec.jabatan = rec.jabatan || k.jabatan;
      if (!admin) { rec.status = 'DRAFT'; rec.nomor = ''; rec.urut = ''; rec.tahun = ''; }
      else {
        const st = d.status !== undefined ? d.status : (old ? old.status : 'DRAFT');
        if (st !== 'DRAFT' && st !== 'DATA_AWAL') throw new ApiError('DATA_SALAH', 'Status hanya DRAFT atau DATA_AWAL');
        rec.status = st;
        const nomor = String(d.nomor !== undefined ? d.nomor : (old ? old.nomor : '')).trim();
        if (nomor) {
          const pn = parseNomor(nomor);
          if (!pn) throw new ApiError('NOMOR_FORMAT', 'Format nomor tidak dikenal');
          if (nomorTerpakai(nomor, demo.kontrak.filter((x) => x.id !== rec.id))) throw new ApiError('NOMOR_GANDA', 'Nomor sudah dipakai SK lain');
          rec.nomor = nomor.replace(/^\s*Nomor\s*:\s*/i, ''); rec.urut = pn.urut; rec.tahun = pn.tahun;
        } else { rec.nomor = ''; rec.urut = ''; rec.tahun = ''; }
      }
      if (old) { Object.assign(old, rec); return outK(old); }
      rec.id = 'S' + String(demo.kontrak.length + 1).padStart(3, '0');
      demo.kontrak.push(rec);
      return outK(rec);
    }
    case 'kontrak.terbitkan': {
      if (p.role !== 'SUPER') throw new ApiError('DILARANG', 'Hanya admin utama yang boleh menerbitkan SK');
      const rec = demo.kontrak.find((x) => x.id === payload.id);
      if (!rec) throw new ApiError('TIDAK_ADA', 'SK tidak ditemukan');
      if (rec.status === 'TERBIT') throw new ApiError('SK_TERKUNCI', 'SK sudah terbit');
      const tahun = Number(rec.tgl_tetapkan.slice(0, 4)), bulan = Number(rec.tgl_tetapkan.slice(5, 7));
      if (!rec.nomor || payload.buat_nomor_baru) {
        const r = nomorBerikutnya({ jenis: rec.jenis, tahun, records: demo.kontrak.filter((x) => x.id !== rec.id), counters: demo.counters });
        if (!r.ok) throw new ApiError(r.error, `Nomor terakhir ${r.key} belum diatur`);
        rec.nomor = formatNomor({ jenis: rec.jenis, urut: r.urut, bulan, tahun, romawi: true });
      }
      const pn = parseNomor(rec.nomor);
      rec.urut = pn.urut; rec.tahun = pn.tahun; rec.status = 'TERBIT';
      return outK(rec);
    }
    case 'kontrak.arsip': {
      if (p.role !== 'SUPER') throw new ApiError('DILARANG', 'Hanya admin utama');
      const rec = demo.kontrak.find((x) => x.id === payload.id);
      if (!rec) throw new ApiError('TIDAK_ADA', 'SK tidak ditemukan');
      if (rec.status !== 'TERBIT') throw new ApiError('DATA_SALAH', 'Hanya SK yang sudah terbit yang diarsipkan');
      if (!String(payload.pdf_base64 || '').startsWith('JVBER')) throw new ApiError('DATA_SALAH', 'Berkas bukan PDF');
      rec.arsip_file_id = 'demo-' + rec.id;
      return { id: rec.id, arsip_file_id: rec.arsip_file_id, url: '#contoh-drive' };
    }
    case 'users.list': if (p.role !== 'SUPER') throw new ApiError('DILARANG', 'Tidak punya akses'); return demo.users;
    default: throw new ApiError('BELUM_ADA', 'Fitur ini dibuat di tahap berikutnya');
  }
}

async function kirim(action, payload = {}) {
  const token = getToken();
  if (modeContoh()) {
    await new Promise((r) => setTimeout(r, 120));
    return demoCall(action, payload, token);
  }
  let res;
  try {
    res = await fetch(CONFIG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, idToken: token, payload }) });
  } catch (e) {
    throw new ApiError('JARINGAN', 'Tidak bisa terhubung. Cek internet lalu coba lagi.');
  }
  let j;
  try { j = await res.json(); } catch (e) { throw new ApiError('RESPON_RUSAK', 'Jawaban server tidak terbaca. Coba lagi.'); }
  if (!j.ok) throw new ApiError(j.error, j.message);
  return j.data;
}

// ---------- cache sesi ----------
// Data terakhir disimpan di sessionStorage: hilang saat tab ditutup, jadi tidak tertinggal di perangkat.
// Dipakai supaya halaman langsung tampil, lalu diperbarui diam-diam dari server.
const KUNCI_CACHE = 'skyasic.cache';
const TULIS = new Set(['karyawan.save', 'kontrak.save', 'kontrak.terbitkan', 'kontrak.arsip', 'settings.set', 'users.update']);
const DATA_DAFTAR = ['karyawan.list', 'kontrak.list', 'settings.get', 'users.list'];
let cache = null;

function muatCache() {
  if (cache) return cache;
  cache = {};
  try { cache = JSON.parse(sessionStorage.getItem(KUNCI_CACHE) || '{}') || {}; } catch (e) { /* diabaikan */ }
  return cache;
}
function simpanCache() { try { sessionStorage.setItem(KUNCI_CACHE, JSON.stringify(cache)); } catch (e) { /* penuh atau diblokir: abaikan */ } }
export function isiCache(kunci, data) { muatCache()[kunci] = data; simpanCache(); }
export function dariCache(kunci) { return muatCache()[kunci]; }
export function hapusCache() { cache = {}; try { sessionStorage.removeItem(KUNCI_CACHE); } catch (e) { /* diabaikan */ } }

export async function call(action, payload = {}) {
  const data = await kirim(action, payload);
  if (TULIS.has(action)) { const c = muatCache(); DATA_DAFTAR.forEach((k) => delete c[k]); delete c.boot; simpanCache(); }
  return data;
}

// Buka aplikasi: satu panggilan untuk user, pengaturan, karyawan, SK, dan jumlah antrean persetujuan.
export async function boot() {
  const d = await kirim('boot', {});
  if (d.settings) {
    isiCache('boot', d);
    isiCache('settings.get', d.settings); isiCache('karyawan.list', d.karyawan); isiCache('kontrak.list', d.kontrak);
  }
  return d;
}
export const bootTersimpan = () => { const b = dariCache('boot'); return b ? JSON.parse(JSON.stringify(b)) : undefined; };

// Ambil daftar. Kalau sudah ada di cache, langsung dikembalikan lalu diperbarui di belakang;
// kalau data dari server berbeda, onBaru(data) dipanggil.
export async function daftar(action, { onBaru } = {}) {
  const salin = (x) => JSON.parse(JSON.stringify(x));
  const lama = dariCache(action);
  const ambil = async () => { const d = await call(action); isiCache(action, d); return salin(d); };
  if (lama === undefined) return ambil();
  ambil().then((d) => { if (onBaru && JSON.stringify(d) !== JSON.stringify(lama)) onBaru(d); }).catch(() => { /* cache tetap dipakai */ });
  return salin(lama);
}

// Cek keaslian SK dari QR. Tanpa login.
export const cekKeaslian = (kode) => kirim('cek', { kode });
