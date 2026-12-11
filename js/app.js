import { CONFIG } from './config.js';
import * as api from './api.js';
import { modeContoh } from './api.js';
import { getToken, setToken, tokenMasihBerlaku, keluar } from './auth.js';
import { esc, icon, toast, hariIniWita } from './ui.js';
import { loginHtml, loginMount } from './pages/login.js';
import { gateHtml } from './pages/gate.js';
import * as beranda from './pages/beranda.js';
import * as karyawan from './pages/karyawan.js';
import * as skPage from './pages/sk.js';
import * as persetujuan from './pages/persetujuan.js';
import * as pengaturan from './pages/pengaturan.js';
import * as riwayat from './pages/riwayat.js';
import { soon } from './pages/soon.js';
import { cekHtml, cekMount } from './pages/cek.js';
import { HALAMAN_SK } from './sk-util.js';

const root = document.getElementById('app');
const state = { user: null, settings: null, pending: 0, today: hariIniWita() };

// ---------- tema ----------
function temaAwal() {
  try { const t = localStorage.getItem('skyasic.tema'); if (t) return t; } catch (e) { /* diabaikan */ }
  return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function setTema(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('skyasic.tema', t); } catch (e) { /* diabaikan */ }
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === 'dark' ? '#15100B' : '#F97316';
}
const temaSekarang = () => document.documentElement.dataset.theme || 'light';

// ---------- menu ----------
const MENU = [
  { id: 'beranda', label: 'Beranda', icon: 'home' },
  { id: 'karyawan', label: 'Karyawan', icon: 'users' },
  { id: 'sk-karyawan', label: 'SK Karyawan', icon: 'filecheck', grup: 'SK Yayasan' },
  { id: 'sk-kepsek', label: 'SK Kepsek', icon: 'filecheck', grup: 'SK Yayasan' },
  { id: 'sk-manager', label: 'SK Manager', icon: 'filecheck', grup: 'SK Yayasan' },
  { id: 'persetujuan', label: 'Persetujuan admin', icon: 'shield', super: true, grup: 'Khusus admin utama' },
  { id: 'pengaturan', label: 'Pengaturan', icon: 'gear', super: true },
  { id: 'log', label: 'Riwayat aktivitas', icon: 'history', super: true },
];
const menuUntuk = (u) => MENU.filter((m) => !m.super || u.role === 'SUPER');
const halamanSK = (id) => String(id).startsWith('sk-');


const inisial = (n) => (String(n).trim()[0] || '?').toUpperCase();
const peran = (u) => (u.role === 'SUPER' ? 'Admin utama' : 'Admin unit');

function navHtml(u, aktifId) {
  let grup = '';
  return menuUntuk(u).map((m) => {
    const g = m.grup && m.grup !== grup ? `<div class="nav-group">${esc(m.grup)}</div>` : '';
    if (m.grup) grup = m.grup;
    const cnt = m.id === 'persetujuan' && state.pending ? `<span class="cnt">${state.pending}</span>` : '';
    return `${g}<a href="#/${m.id}" ${m.id === aktifId ? 'aria-current="page"' : ''}>${icon(m.icon)}<span>${esc(m.label)}</span>${cnt}</a>`;
  }).join('');
}

function shellHtml(aktifId) {
  const u = state.user;
  const judul = HALAMAN_SK[aktifId]?.judul || (MENU.find((m) => m.id === aktifId) || MENU[0]).label;
  const temaIkon = temaSekarang() === 'dark' ? 'sun' : 'moon';
  const temaTeks = temaSekarang() === 'dark' ? 'Mode terang' : 'Mode gelap';
  const tab = ['beranda', 'karyawan', 'sk-karyawan'].map((id) => {
    const m = MENU.find((x) => x.id === id);
    const on = id === aktifId || (id === 'sk-karyawan' && halamanSK(aktifId));
    return `<a href="#/${id}" ${on ? 'aria-current="page"' : ''}>${icon(m.icon, 22)}<span>${id === 'sk-karyawan' ? 'SK' : esc(m.label)}</span></a>`;
  }).join('');
  const lainnyaAktif = !['beranda', 'karyawan'].includes(aktifId) && !halamanSK(aktifId);
  return `
  <div class="shell">
    <aside class="side" aria-label="Menu utama">
      <div class="brand"><img src="assets/logo.png" alt=""><div><b>${esc(CONFIG.APP_NAME)}</b><span>SK kontrak kerja</span></div></div>
      <nav class="nav">${navHtml(u, aktifId)}</nav>
      <div class="side-foot">
        <button class="side-btn" data-act="tema">${icon(temaIkon)}<span>${temaTeks}</span></button>
        <div class="who"><span class="av">${esc(inisial(u.nama))}</span><div><b>${esc(u.nama)}</b><span>${peran(u)}</span></div></div>
        <button class="side-btn" data-act="keluar">${icon('logout')}<span>Keluar</span></button>
      </div>
    </aside>
    <div class="main">
      <header class="top"><h1>${esc(judul)}</h1><span class="sp"></span><button class="icon-btn" data-act="tema" aria-label="${temaTeks}">${icon(temaIkon)}</button></header>
      <main class="view" id="view" tabindex="-1"></main>
    </div>
  </div>
  <nav class="tabbar" aria-label="Menu">${tab}<button type="button" data-act="lainnya" ${lainnyaAktif ? 'aria-current="page"' : ''}>${icon('more', 22)}<span>Lainnya</span></button></nav>
  <div class="drawer" id="drawer">
    <div class="scrim" data-act="tutup"></div>
    <div class="sheet" role="dialog" aria-label="Menu lainnya">
      <div class="grip"></div>
      <div class="who"><span class="av">${esc(inisial(u.nama))}</span><div><b>${esc(u.nama)}</b><span>${peran(u)}</span></div></div>
      <nav class="nav">${navHtml(u, aktifId)}</nav>
      <button class="side-btn" data-act="tema">${icon(temaIkon)}<span>${temaTeks}</span></button>
      <button class="side-btn" data-act="keluar">${icon('logout')}<span>Keluar</span></button>
    </div>
  </div>`;
}

// ---------- alur ----------
function tampilLogin(pesan) {
  root.innerHTML = loginHtml({ contoh: modeContoh(), pesan });
  loginMount(root, { contoh: modeContoh(), onToken: masuk, onGagal: (m) => toast(m, 'error') });
}

async function masuk(token) {
  setToken(token);
  await mulai();
}

function logout(pesan) {
  keluar(); api.hapusCache();
  state.user = null; state.settings = null; state.pending = 0;
  tampilLogin(pesan);
}

function tampilGate() {
  root.innerHTML = gateHtml(state.user);
  root.querySelector('#cek').addEventListener('click', mulai);
  root.querySelector('#keluar').addEventListener('click', () => logout());
}

function tanganiGalat(e) {
  if (e.code === 'TOKEN_TIDAK_VALID' || e.code === 'BELUM_LOGIN') { logout('Sesi habis. Masuk lagi untuk lanjut.'); return true; }
  return false;
}

// Perbarui angka merah di menu tanpa menggambar ulang halaman.
function ubahPending(n) {
  state.pending = n;
  root.querySelectorAll('a[href="#/persetujuan"]').forEach((a) => {
    let c = a.querySelector('.cnt');
    if (!n) { c?.remove(); return; }
    if (!c) { c = document.createElement('span'); c.className = 'cnt'; a.appendChild(c); }
    c.textContent = n;
  });
}

async function mulai() {
  if (adaCek()) return tampilCek();
  if (!getToken() || !tokenMasihBerlaku()) { api.hapusCache(); setToken(null); return tampilLogin(); }
  state.today = hariIniWita();
  // Ada data tersimpan dari tab ini: tampilkan langsung, perbarui diam-diam dari server.
  const lama = api.bootTersimpan();
  if (lama && lama.me && lama.me.status === 'APPROVED' && lama.settings) {
    state.user = lama.me; state.settings = lama.settings; state.pending = Number(lama.pending) || 0;
    if (!location.hash || location.hash === '#') location.hash = '#/beranda';
    await tampilHalaman();
    api.boot().then((b) => {
      if (!b.settings) { state.user = b.me; tampilGate(); return; }
      state.user = b.me; state.settings = b.settings; ubahPending(Number(b.pending) || 0);
    }).catch((e) => { tanganiGalat(e); });
    return;
  }
  root.innerHTML = '<div class="gate"><div class="skel" style="width:220px;height:20px"></div></div>';
  try {
    const b = await api.boot();
    state.user = b.me;
    if (state.user.status !== 'APPROVED') return tampilGate();
    state.settings = b.settings;
    state.pending = Number(b.pending) || 0;
  } catch (e) {
    if (tanganiGalat(e)) return;
    root.innerHTML = `<div class="gate"><div class="gate-card bad"><div class="badge">${icon('alert', 34)}</div><h2>Tidak bisa membuka aplikasi</h2><p>${esc(e.message)}</p><div class="acts"><button class="btn btn-primary" id="ulang">Coba lagi</button></div></div></div>`;
    root.querySelector('#ulang').addEventListener('click', mulai);
    return;
  }
  if (!location.hash || location.hash === '#') location.hash = '#/beranda';
  await tampilHalaman();
}

// Halaman publik #/cek/<kode>: bisa dibuka tanpa login.
const adaCek = () => /^#\/cek\//.test(location.hash);
function tampilCek() {
  const kode = decodeURIComponent(location.hash.replace(/^#\/cek\//, '').split('?')[0]);
  document.title = `Cek keaslian SK - ${CONFIG.APP_NAME}`;
  root.innerHTML = cekHtml(kode);
  cekMount(root, kode);
}

async function tampilHalaman() {
  if (adaCek()) return tampilCek();
  if (!state.user || state.user.status !== 'APPROVED') return;
  let id = (location.hash.replace(/^#\//, '').split('?')[0]) || 'beranda';
  if (id === 'sk') { location.replace('#/sk-karyawan'); return; }
  const menu = MENU.find((m) => m.id === id);
  const aktifId = menu ? id : 'beranda';
  root.innerHTML = shellHtml(aktifId);
  document.title = `${HALAMAN_SK[aktifId]?.judul || (menu ? menu.label : 'Beranda')} - ${CONFIG.APP_NAME}`;
  const view = root.querySelector('#view');
  if (menu && menu.super && state.user.role !== 'SUPER') {
    view.innerHTML = soon('shield', 'Halaman ini khusus admin utama', 'Akunmu tidak punya akses ke halaman ini.');
    return;
  }
  if (aktifId === 'beranda') {
    view.innerHTML = beranda.skeleton;
    try {
      view.innerHTML = await beranda.render({ user: state.user, settings: state.settings, today: state.today, pending: state.pending });
    } catch (e) {
      if (tanganiGalat(e)) return;
      view.innerHTML = `<div class="card soon"><div class="badge">${icon('alert', 36)}</div><h2>Data belum bisa dimuat</h2><p>${esc(e.message)}</p><p style="margin-top:16px"><button class="btn btn-primary" id="ulang">Coba lagi</button></p></div>`;
      view.querySelector('#ulang').addEventListener('click', tampilHalaman);
    }
  } else if (halamanSK(aktifId)) {
    await skPage.mount(view, { user: state.user, settings: state.settings, today: state.today, tangani: tanganiGalat, halaman: HALAMAN_SK[aktifId] });
  } else if (aktifId === 'karyawan') {
    await karyawan.mount(view, { user: state.user, settings: state.settings, today: state.today, tangani: tanganiGalat });
  } else {
    const c = { user: state.user, settings: state.settings, today: state.today, tangani: tanganiGalat, ubahPending };
    if (aktifId === 'persetujuan') await persetujuan.mount(view, c);
    else if (aktifId === 'pengaturan') await pengaturan.mount(view, c);
    else if (aktifId === 'log') await riwayat.mount(view, c);
  }
}

// ---------- klik global ----------
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'tema') { setTema(temaSekarang() === 'dark' ? 'light' : 'dark'); if (state.user) tampilHalaman(); }
  if (act === 'keluar') logout();
  if (act === 'lainnya') document.getElementById('drawer').classList.add('open');
  if (act === 'tutup') document.getElementById('drawer').classList.remove('open');
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') document.getElementById('drawer')?.classList.remove('open'); });
window.addEventListener('hashchange', () => { if (!adaCek() && !state.user) { mulai(); return; } tampilHalaman(); });

setTema(temaAwal());
mulai();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* tidak fatal */ });
}
