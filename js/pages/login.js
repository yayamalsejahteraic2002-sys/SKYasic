import { CONFIG } from '../config.js';
import { esc } from '../ui.js';
import { pasangTombolGoogle } from '../auth.js';

const ILUSTRASI = `
<svg class="ill" viewBox="0 0 560 400" role="img" aria-label="Gedung sekolah dengan surat keputusan dan buku">
  <circle cx="280" cy="212" r="176" fill="#fff" opacity=".14"/>
  <circle cx="280" cy="212" r="128" fill="#fff" opacity=".12"/>
  <rect x="120" y="330" width="320" height="14" rx="7" fill="#7C2D12" opacity=".35"/>
  <rect x="196" y="176" width="168" height="154" fill="#fff"/>
  <polygon points="178,180 280,112 382,180" fill="#7C2D12"/>
  <rect x="277" y="70" width="5" height="46" fill="#7C2D12"/>
  <polygon points="282,72 322,84 282,98" fill="#FBBF24"/>
  <rect x="256" y="256" width="48" height="74" rx="24" ry="24" fill="#EA580C"/>
  <rect x="214" y="198" width="30" height="34" rx="6" fill="#FDE68A"/><rect x="316" y="198" width="30" height="34" rx="6" fill="#FDE68A"/>
  <rect x="214" y="250" width="30" height="34" rx="6" fill="#FDE68A"/><rect x="316" y="250" width="30" height="34" rx="6" fill="#FDE68A"/>
  <circle cx="280" cy="168" r="14" fill="#FBBF24"/><circle cx="280" cy="168" r="8" fill="#fff"/>
  <g transform="translate(34 118)">
    <rect width="150" height="104" rx="18" fill="#fff"/>
    <rect x="16" y="18" width="62" height="9" rx="4.5" fill="#FED7AA"/>
    <rect x="16" y="38" width="118" height="8" rx="4" fill="#FFEDD5"/>
    <rect x="16" y="54" width="96" height="8" rx="4" fill="#FFEDD5"/>
    <rect x="16" y="76" width="54" height="14" rx="7" fill="#F97316"/>
    <circle cx="124" cy="26" r="13" fill="#FBBF24"/><path d="M118 26l4.5 4.5L131 22" stroke="#7C2D12" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g transform="translate(386 206)">
    <rect width="140" height="112" rx="18" fill="#fff"/>
    <rect x="16" y="16" width="44" height="9" rx="4.5" fill="#FED7AA"/>
    <rect x="16" y="34" width="108" height="7" rx="3.5" fill="#FFEDD5"/><rect x="16" y="48" width="108" height="7" rx="3.5" fill="#FFEDD5"/><rect x="16" y="62" width="70" height="7" rx="3.5" fill="#FFEDD5"/>
    <circle cx="100" cy="84" r="17" fill="none" stroke="#EA580C" stroke-width="3" stroke-dasharray="3 3"/>
    <path d="M88 86c8-12 14 8 24-4" stroke="#7C2D12" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  </g>
  <g transform="translate(120 296)">
    <path d="M0 22c24-10 44-10 56 0 12-10 32-10 56 0v16c-24-10-44-10-56 0-12-10-32-10-56 0z" fill="#fff"/>
    <path d="M56 22v16" stroke="#F97316" stroke-width="3"/>
  </g>
  <circle cx="96" cy="300" r="6" fill="#FDE68A"/><circle cx="470" cy="126" r="8" fill="#FDE68A"/><circle cx="446" cy="160" r="4" fill="#fff"/><circle cx="150" cy="86" r="5" fill="#fff"/>
</svg>`;

export function loginHtml({ contoh, pesan }) {
  const aksi = contoh
    ? `<div class="persona" role="group" aria-label="Pilih peran contoh">
         <button type="button" data-p="super"><span class="av">K</span><span><b>Admin utama</b><span>Semua unit, bisa menerbitkan SK</span></span></button>
         <button type="button" data-p="sd"><span class="av">S</span><span><b>Admin unit SDIT</b><span>Hanya melihat unit SDIT</span></span></button>
         <button type="button" data-p="pending"><span class="av">B</span><span><b>Admin baru</b><span>Menunggu persetujuan</span></span></button>
       </div>
       <p class="demo-note">Mode contoh. Semua nama dan angka di sini karangan. Login Google aktif setelah backend dipasang.</p>`
    : `<div class="gbtn" id="gbtn" aria-live="polite"></div>
       <p class="info">Admin unit perlu disetujui admin utama sebelum bisa membuka data.</p>`;
  return `
  <main class="login">
    <section class="login-art">
      <div class="login-brand"><img src="assets/logo.png" alt=""><span>${esc(CONFIG.YAYASAN)}</span></div>
      ${ILUSTRASI}
      <div>
        <h1>Semua SK kontrak kerja, rapi dan tersimpan.</h1>
        <p>Buat SK, perpanjang kontrak, dan cetak ulang SK lama kapan saja untuk urusan administrasi.</p>
      </div>
    </section>
    <section class="login-side">
      <div class="login-card">
        <img class="logo" src="assets/logo.png" alt="Logo Yayasan">
        <h2>${esc(CONFIG.APP_NAME)}</h2>
        <p class="sub">${contoh ? 'Pilih peran untuk mencoba' : 'Masuk dengan akun Google'}</p>
        ${pesan ? `<p class="demo-note" role="alert" style="margin-top:16px;background:var(--bad-bg);color:var(--bad)">${esc(pesan)}</p>` : ''}
        ${aksi}
        <p class="ver">Versi ${esc(CONFIG.VERSION)}</p>
      </div>
    </section>
  </main>`;
}

export function loginMount(root, { contoh, onToken, onGagal }) {
  if (contoh) {
    root.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => onToken('demo:' + b.dataset.p)));
    return;
  }
  const el = root.querySelector('#gbtn');
  pasangTombolGoogle(el, onToken, Math.min(320, el.clientWidth || 320)).catch((e) => onGagal(e.message));
}
