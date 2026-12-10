import { icon, esc } from '../ui.js';

const TEKS = {
  PENDING: { judul: 'Menunggu persetujuan', isi: 'Akun ini sudah terdaftar. Admin utama akan memilih unit yang boleh kamu buka. Coba cek lagi setelah dikabari.', ikon: 'clock', bad: false },
  REJECTED: { judul: 'Permintaan ditolak', isi: 'Admin utama tidak menyetujui akun ini. Hubungi admin utama kalau menurutmu ini keliru.', ikon: 'x', bad: true },
  DISABLED: { judul: 'Akun dinonaktifkan', isi: 'Akses akun ini dimatikan oleh admin utama. Hubungi admin utama untuk mengaktifkan lagi.', ikon: 'x', bad: true },
};

export function gateHtml(user) {
  const t = TEKS[user.status] || TEKS.PENDING;
  return `
  <main class="gate">
    <div class="gate-card ${t.bad ? 'bad' : ''}">
      <div class="badge">${icon(t.ikon, 34)}</div>
      <h2>${t.judul}</h2>
      <p>${t.isi}</p>
      <div class="who">${esc(user.email)}</div>
      <div class="acts">
        <button class="btn btn-primary" id="cek">Cek lagi</button>
        <button class="btn btn-ghost" id="keluar">Keluar</button>
      </div>
    </div>
  </main>`;
}
