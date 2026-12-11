// Halaman publik: periksa keaslian SK dari QR Code. Tanpa login, hanya data minimal.
import * as api from '../api.js';
import { CONFIG } from '../config.js';
import { esc, icon, tglPendek, hariIniWita } from '../ui.js';

const baris = (k, v) => `<div class="cek-row"><span>${esc(k)}</span><b>${esc(v || '-')}</b></div>`;

export function cekHtml(kode) {
  return `
  <main class="gate cek">
    <div class="gate-card" id="cekKartu" aria-live="polite">
      <div class="badge">${icon('clock', 34)}</div>
      <h2>Memeriksa SK</h2>
      <p>Tunggu sebentar.</p>
    </div>
  </main>`;
}

export async function cekMount(root, kode) {
  const kartu = root.querySelector('#cekKartu');
  try {
    const d = await api.cekKeaslian(kode);
    const habis = d.akhir && d.akhir < hariIniWita();
    kartu.innerHTML = `
      <div class="badge">${icon('check', 34)}</div>
      <h2>SK ini asli</h2>
      <p>Tercatat di ${esc(CONFIG.APP_NAME)}, Yayasan Amal Sejahtera Insan Cendikia.</p>
      <div class="cek-data">
        ${baris('Nomor SK', d.nomor)}
        ${baris('Nama', d.nama)}
        ${baris('Jabatan', d.jabatan)}
        ${baris('Unit', d.unit)}
        ${baris('Masa berlaku', `${tglPendek(d.mulai)} sampai ${tglPendek(d.akhir)}`)}
        ${baris('Ditetapkan', tglPendek(d.tgl_tetapkan))}
      </div>
      ${habis ? '<p class="note" style="margin-top:12px">Masa berlaku SK ini sudah berakhir.</p>' : ''}`;
  } catch (e) {
    const tidakAda = e.code === 'TIDAK_ADA';
    kartu.classList.add('bad');
    kartu.innerHTML = `
      <div class="badge">${icon(tidakAda ? 'x' : 'alert', 34)}</div>
      <h2>${tidakAda ? 'SK tidak ditemukan' : 'Belum bisa memeriksa'}</h2>
      <p>${tidakAda ? 'Kode ini tidak cocok dengan SK mana pun yang sudah terbit. Jangan percaya dokumen ini sebelum dikonfirmasi ke yayasan.' : esc(e.message)}</p>`;
  }
}
