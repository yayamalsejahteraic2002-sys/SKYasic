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
  { id: 'sk', label: 'SK Kontrak', icon: 'filecheck' },
  { id: 'persetujuan', label: 'Persetujuan admin', icon: 'shield', super: true, grup: 'Khusus admin utama' },
  { id: 'pengaturan', label: 'Pengaturan', icon: 'gear', super: true },
  { id: 'log', label: 'Riwayat aktivitas', icon: 'history', super: true },
];
const menuUntuk = (u) => MENU.filter((m) => !m.super || u.role === 'SUPER');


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
  const judul = (MENU.find((m) => m.id === aktifId) || MENU[0]).label;
  const temaIkon = temaSekarang() === 'dark' ? 'sun' : 'moon';
  const temaTeks = temaSekarang() === 'dark' ? 'Mode terang' : 'Mode gelap';
  const tab = ['beranda', 'karyawan', 'sk'].map((id) => {
    const m = MENU.find((x) => x.id === id);
    return `<a href="#/${id}" ${id === aktifId ? 'aria-current="page"' : ''}>${icon(m.icon, 22)}<span>${m.id === 'sk' ? 'SK' : esc(m.label)}</span></a>`;
  }).join('');
  const lainnyaAktif = !['beranda', 'karyawan', 'sk'].includes(aktifId);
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
  keluar();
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
  if (!getToken() || !tokenMasihBerlaku()) { setToken(null); return tampilLogin(); }
  root.innerHTML = '<div class="gate"><div class="skel" style="width:220px;height:20px"></div></div>';
  try {
    state.user = await api.call('me');
    state.today = hariIniWita();
    if (state.user.status !== 'APPROVED') return tampilGate();
    state.settings = await api.call('settings.get');
    state.pending = 0;
    if (state.user.role === 'SUPER') {
      try { state.pending = (await api.call('users.list')).filter((x) => x.status === 'PENDING').length; } catch (e) { /* tidak fatal */ }
    }
  } catch (e) {
    if (tanganiGalat(e)) return;
    root.innerHTML = `<div class="gate"><div class="gate-card bad"><div class="badge">${icon('alert', 34)}</div><h2>Tidak bisa membuka aplikasi</h2><p>${esc(e.message)}</p><div class="acts"><button class="btn btn-primary" id="ulang">Coba lagi</button></div></div></div>`;
    root.querySelector('#ulang').addEventListener('click', mulai);
    return;
  }
  if (!location.hash || location.hash === '#') location.hash = '#/beranda';
  await tampilHalaman();
}

async function tampilHalaman() {
  if (!state.user || state.user.status !== 'APPROVED') return;
  const id = (location.hash.replace(/^#\//, '').split('?')[0]) || 'beranda';
  const menu = MENU.find((m) => m.id === id);
  const aktifId = menu ? id : 'beranda';
  root.innerHTML = shellHtml(aktifId);
  document.title = `${menu ? menu.label : 'Beranda'} - ${CONFIG.APP_NAME}`;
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
  } else if (aktifId === 'sk') {
    await skPage.mount(view, { user: state.user, settings: state.settings, today: state.today, tangani: tanganiGalat });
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
window.addEventListener('hashchange', tampilHalaman);

setTema(temaAwal());
mulai();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* tidak fatal */ });
}
