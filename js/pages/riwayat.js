import * as api from '../api.js';
import { KELOMPOK_LOG, kelompokAksi, labelAksi, ringkasLog, filterLog, waktuWita } from '../admin-util.js';
import { esc, icon } from '../ui.js';

const BATAS = 100;

export async function mount(view, ctx) {
  view.innerHTML = `<div class="skel" style="height:100px"></div><div class="skel" style="height:360px;margin-top:16px"></div>`;
  let rows;
  try { rows = await api.call('log.list'); } catch (e) {
    if (ctx.tangani(e)) return;
    view.innerHTML = `<div class="card soon"><div class="badge">${icon('alert', 36)}</div><h2>Data belum bisa dimuat</h2><p>${esc(e.message)}</p><p style="margin-top:16px"><button class="btn btn-primary" id="ulang">Coba lagi</button></p></div>`;
    view.querySelector('#ulang').addEventListener('click', () => mount(view, ctx));
    return;
  }
  const F = { q: '', kelompok: '' };
  view.innerHTML = `
    <section class="card toolbar" aria-label="Cari dan saring">
      <div class="toolrow">
        <label class="search"><span class="sr">Cari riwayat</span>${icon('history', 18)}<input id="cari" type="search" placeholder="Cari nama, email, atau nomor SK" autocomplete="off"></label>
        <div class="seg" id="seg" role="group" aria-label="Jenis kegiatan"></div>
      </div>
    </section>
    <div class="count" id="hitung" aria-live="polite"></div>
    <section class="card" id="daftar" style="padding:8px 12px"></section>`;
  const daftar = view.querySelector('#daftar'), seg = view.querySelector('#seg'), hitung = view.querySelector('#hitung');

  function gambar() {
    seg.innerHTML = ['', ...KELOMPOK_LOG].map((k) => `<button type="button" data-v="${k}" aria-pressed="${F.kelompok === k}" class="${F.kelompok === k ? 'g' : ''}">${k || 'Semua'}</button>`).join('');
    const hasil = filterLog(rows, F);
    hitung.textContent = `${hasil.length} dari ${rows.length} kegiatan. Menampilkan 200 terbaru.`;
    if (!hasil.length) { daftar.innerHTML = `<div class="empty" style="margin:12px 4px"><b>${rows.length ? 'Tidak ada yang cocok' : 'Belum ada kegiatan'}</b>${rows.length ? 'Coba kata lain atau ganti saringan.' : 'Kegiatan akan tercatat di sini.'}</div>`; return; }
    const t = hasil.slice(0, BATAS);
    daftar.innerHTML = `
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Siapa</th><th>Kegiatan</th><th>Keterangan</th></tr></thead><tbody>
      ${t.map((r) => `<tr><td style="white-space:nowrap">${esc(waktuWita(r.waktu))}</td><td>${esc(r.email)}</td><td><span class="unit-tag">${esc(kelompokAksi(r.aksi))}</span> ${esc(labelAksi(r.aksi))}</td><td>${esc(ringkasLog(r))}</td></tr>`).join('')}</tbody></table></div>
      <div class="cards">${t.map((r) => `<div class="lcard"><b>${esc(labelAksi(r.aksi))}</b><div class="meta">${esc(ringkasLog(r))}</div><div class="meta">${esc(r.email)}</div><div class="meta">${esc(waktuWita(r.waktu))}</div></div>`).join('')}</div>
      ${hasil.length > BATAS ? `<p class="count" style="text-align:center">Menampilkan ${BATAS} pertama. Persempit pencarian untuk melihat sisanya.</p>` : ''}`;
  }
  let tm;
  view.querySelector('#cari').addEventListener('input', (ev) => { clearTimeout(tm); tm = setTimeout(() => { F.q = ev.target.value; gambar(); }, 120); });
  seg.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; F.kelompok = b.dataset.v; gambar(); });
  gambar();
}
