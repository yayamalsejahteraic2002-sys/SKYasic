import * as api from '../api.js';
import { kelompokPengguna, unitDari, NAMA_PENGGUNA } from '../admin-util.js';
import { inisial } from '../karyawan-util.js';
import { esc, icon, toast } from '../ui.js';

const pill = (st) => { const [k, t] = NAMA_PENGGUNA[st] || ['mute', st]; return `<span class="pill ${k}">${t}</span>`; };

export async function mount(view, ctx) {
  view.innerHTML = `<div class="skel" style="height:160px"></div><div class="skel" style="height:260px;margin-top:16px"></div>`;
  let users;
  try { users = await api.call('users.list'); } catch (e) {
    if (ctx.tangani(e)) return;
    view.innerHTML = `<div class="card soon"><div class="badge">${icon('alert', 36)}</div><h2>Data belum bisa dimuat</h2><p>${esc(e.message)}</p><p style="margin-top:16px"><button class="btn btn-primary" id="ulang">Coba lagi</button></p></div>`;
    view.querySelector('#ulang').addEventListener('click', () => mount(view, ctx));
    return;
  }
  const units = ctx.settings.units;

  const kartu = (u) => {
    const pilih = unitDari(u.units);
    const tombol = u.status === 'PENDING'
      ? `<button class="btn btn-primary" data-do="APPROVED">${icon('check', 18)} Setujui</button><button class="btn btn-ghost" data-do="REJECTED">Tolak</button>`
      : u.status === 'APPROVED'
        ? `<button class="btn btn-primary" data-do="APPROVED">Simpan unit</button><button class="btn btn-ghost" data-do="DISABLED">Nonaktifkan</button>`
        : `<button class="btn btn-primary" data-do="APPROVED">${icon('check', 18)} Setujui lagi</button>`;
    return `<article class="card ucard" data-email="${esc(u.email)}">
      <div class="uhead"><span class="av">${esc(inisial(u.nama || u.email))}</span><div style="min-width:0"><b>${esc(u.nama || u.email)}</b><div class="meta">${esc(u.email)}</div></div>${pill(u.status)}</div>
      <fieldset class="opts"><legend>Unit yang boleh dibuka</legend>${units.map((x) => `<label class="opt"><input type="checkbox" value="${esc(x)}" ${pilih.includes(x) ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}</fieldset>
      <p class="ferr" role="alert"></p>
      <div class="mact" style="margin-top:12px">${tombol}</div></article>`;
  };

  function gambar() {
    const g = kelompokPengguna(users);
    const blok = (judul, arr, kosong) => `<h2 class="sec">${judul} <span class="pill mute">${arr.length}</span></h2>${arr.length ? `<div class="ugrid">${arr.map(kartu).join('')}</div>` : `<div class="empty" style="margin-top:8px">${kosong}</div>`}`;
    view.innerHTML = `
      <p class="note" style="margin-bottom:6px">Admin unit mendaftar dengan akun Google. Di sini kamu pilih unit yang boleh dia buka. Admin utama tidak bisa diubah dari sini.</p>
      ${blok('Menunggu persetujuan', g.menunggu, 'Tidak ada permintaan baru.')}
      ${blok('Admin aktif', g.aktif, 'Belum ada admin unit aktif.')}
      ${g.lain.length ? blok('Ditolak atau nonaktif', g.lain, '') : ''}`;
    ctx.ubahPending(g.menunggu.length);
  }

  view.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-do]'); if (!b) return;
    const card = b.closest('[data-email]'); const err = card.querySelector('.ferr');
    const status = b.dataset.do;
    const pilih = [...card.querySelectorAll('input:checked')].map((x) => x.value);
    err.classList.remove('on');
    if (status === 'APPROVED' && !pilih.length) { err.textContent = 'Pilih minimal satu unit dulu.'; err.classList.add('on'); return; }
    card.querySelectorAll('button').forEach((x) => { x.disabled = true; });
    try {
      const hasil = await api.call('users.update', { email: card.dataset.email, status, units: pilih });
      users = users.map((u) => (u.email === hasil.email ? hasil : u));
      toast(status === 'APPROVED' ? 'Akses disimpan' : status === 'REJECTED' ? 'Permintaan ditolak' : 'Admin dinonaktifkan', 'ok');
      gambar();
    } catch (e) {
      card.querySelectorAll('button').forEach((x) => { x.disabled = false; });
      if (ctx.tangani(e)) return;
      err.textContent = e.message; err.classList.add('on');
    }
  });
  gambar();
}
