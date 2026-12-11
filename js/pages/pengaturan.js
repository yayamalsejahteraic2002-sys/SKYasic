import * as api from '../api.js';
import { DEFAULT_SETTINGS } from '../templates.js';
import { formatNomor, keCounterKey } from '../nomor.js';
import { gabungSettings, NAMA_JENIS } from '../sk-util.js';
import { daftarCounter, cekCounter, cekKetuaDaftar, cekNomorFormat, barisDariTeks, cekUnitBaru } from '../admin-util.js';
import { esc, icon, toast } from '../ui.js';

const lab = (nama, isi, kecil = '', cls = '') => `<label class="fld ${cls}"><span>${nama}</span>${isi}${kecil ? `<small>${kecil}</small>` : ''}</label>`;

export async function mount(view, ctx) {
  const A = ctx.settings;
  const S = () => gabungSettings(DEFAULT_SETTINGS, A);
  const tahunIni = Number(ctx.today.slice(0, 4));

  // Simpan satu kunci pengaturan, lalu perbarui salinan di memori.
  async function simpan(key, value, btn, err) {
    err.classList.remove('on');
    const lama = btn.textContent; btn.disabled = true; btn.textContent = 'Menyimpan';
    try {
      await api.call('settings.set', { key, value });
      A[key] = value;
      toast('Pengaturan disimpan', 'ok');
      return true;
    } catch (e) {
      if (ctx.tangani(e)) return false;
      err.textContent = e.message; err.classList.add('on'); return false;
    } finally { btn.disabled = false; btn.textContent = lama; }
  }
  const ketuaBaris = (k = {}) => `<div class="krow">
    <input data-kf="nama" value="${esc(k.nama || '')}" placeholder="Nama ketua (dengan gelar)" aria-label="Nama ketua">
    <input data-kf="jabatan" value="${esc(k.jabatan || 'Ketua Yayasan')}" placeholder="Jabatan" aria-label="Jabatan">
    <input data-kf="ttd" value="${esc(k.ttd || '')}" placeholder="ttd-2027.png" aria-label="Nama berkas tanda tangan dan stempel" autocapitalize="off" spellcheck="false">
    <input data-kf="mulai" type="date" value="${esc(k.mulai || '')}" aria-label="Berlaku mulai">
    <button type="button" class="icon-btn" data-hapus-ketua aria-label="Hapus baris ketua">${icon('x', 18)}</button></div>`;
  const salah = (err, pesan) => { err.textContent = pesan; err.classList.add('on'); };

  function gambar() {
    const s = S();
    const cs = daftarCounter(A.counters || {});
    const nomor = { prefix: '01.01', singkatan: 'YASIC', romawi: true, ...(A.nomor || {}) };
    view.innerHTML = `
    <section class="card pset" id="s-counter"><h2>Nomor SK terakhir</h2>
      <p class="note">Nomor berikutnya = angka terakhir + 1. Diisi sekali per jenis dan tahun. Setelah itu aplikasi menghitung sendiri dari SK yang terbit.</p>
      <div class="clist">${cs.length ? cs.map((c) => `<div class="crow"><span><b>${NAMA_JENIS[c.jenis] || esc(c.jenis)}</b> ${c.tahun}</span><input type="number" min="0" step="1" inputmode="numeric" data-key="${esc(c.key)}" value="${c.nilai}" aria-label="Nomor terakhir ${esc(c.jenis)} ${c.tahun}"></div>`).join('') : '<div class="empty">Belum ada. Tambahkan di bawah, atau aplikasi akan menanyakan saat SK pertama diterbitkan.</div>'}</div>
      <h3 class="sec">Tambah</h3>
      <div class="fgrid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        ${lab('Jenis SK', `<select id="cj"><option value="GURU">Guru / Karyawan</option><option value="KEPSEK">Kepala Sekolah</option><option value="MANAGER">Manager Yayasan</option></select>`)}
        ${lab('Tahun', `<input id="ct" type="number" value="${tahunIni}" min="2000" max="2100">`)}
        ${lab('Nomor terakhir', `<input id="cn" type="number" min="0" step="1" inputmode="numeric" placeholder="63">`)}
      </div>
      <p class="ferr" role="alert"></p>
      <div class="mact"><button class="btn btn-primary" id="simpan-counter">Simpan nomor</button></div></section>

    <section class="card pset" id="s-nomor"><h2>Format nomor</h2>
      <div class="fgrid">
        ${lab('Awalan', `<input id="np" value="${esc(nomor.prefix)}" autocomplete="off">`, 'Contoh: 01.01')}
        ${lab('Singkatan yayasan', `<input id="ns" value="${esc(nomor.singkatan)}" autocomplete="off">`, 'Contoh: YASIC')}
      </div>
      <p class="note" id="contoh" style="margin-top:12px"></p>
      <p class="ferr" role="alert"></p>
      <div class="mact"><button class="btn btn-primary" id="simpan-nomor">Simpan format</button></div></section>

    <section class="card pset" id="s-unit"><h2>Unit sekolah</h2>
      <p class="note">Nama lengkap dipakai di SK. Unit yang sudah ada tidak bisa dihapus agar riwayat SK tetap utuh.</p>
      ${A.units.map((u, i) => `<div class="urow"><b>${esc(u)}</b>
        <input data-u="${esc(u)}" data-f="nama" value="${esc((s.unit[u] || {}).nama || '')}" placeholder="Nama lengkap unit" aria-label="Nama lengkap ${esc(u)}">
        <input data-u="${esc(u)}" data-f="lokasi" value="${esc((s.unit[u] || {}).lokasi || 'TENGGARONG SEBERANG')}" aria-label="Lokasi ${esc(u)}"></div>`).join('')}
      <h3 class="sec">Tambah unit baru</h3>
      <div class="urow"><input id="nu" placeholder="Singkatan, contoh MADIN" autocomplete="off"><input id="nun" placeholder="Nama lengkap di SK" autocomplete="off"><input id="nul" value="TENGGARONG SEBERANG" aria-label="Lokasi unit baru"></div>
      <p class="ferr" role="alert"></p>
      <div class="mact"><button class="btn btn-primary" id="simpan-unit">Simpan unit</button></div></section>

    <section class="card pset" id="s-kop"><h2>Kop surat dan ketua</h2>
      <div class="fgrid">
        ${lab('Nama yayasan', `<input data-k="nama" value="${esc(s.yayasan.nama)}">`, '', 'full')}
        ${lab('Lokasi', `<input data-k="lokasi" value="${esc(s.yayasan.lokasi)}">`, '', 'full')}
        ${lab('Baris SK Menkumham', `<input data-k="sk_kemenkumham" value="${esc(s.yayasan.sk_kemenkumham)}">`, '', 'full')}
        ${lab('Baris akte notaris', `<input data-k="akte" value="${esc(s.yayasan.akte)}">`, '', 'full')}
        ${lab('Alamat', `<input data-k="alamat" value="${esc(s.yayasan.alamat)}">`, '', 'full')}
        ${lab('Tempat penetapan', `<input data-k="tempat_tetap" value="${esc(s.yayasan.tempat_tetap)}">`)}
        ${lab('Jabatan penanda tangan', `<input id="kj" value="${esc(s.ketua.jabatan)}">`)}
        ${lab('Nama ketua (dengan gelar)', `<input id="kn" value="${esc(s.ketua.nama)}">`, 'Contoh: H. UJU SARJU, S.PKP', 'full')}
      </div>
      <p class="ferr" role="alert"></p>
      <div class="mact"><button class="btn btn-primary" id="simpan-kop">Simpan kop</button></div></section>

    <section class="card pset" id="s-ketua"><h2>Ketua yayasan berikutnya</h2>
      <p class="note">Tiap SK memakai ketua yang berlaku pada tanggal SK ditetapkan, jadi SK lama tetap memakai ketua lama. Ketua di bagian kop di atas dipakai untuk tanggal sebelum ketua pertama di daftar ini. Unggah gambar tanda tangan dan stempel (png) ke folder <b>assets</b> di GitHub lebih dulu, lalu isi namanya di sini.</p>
      <div id="klist">${(A.ketua_daftar || []).map((k) => ketuaBaris(k)).join('')}</div>
      <div class="mact" style="justify-content:flex-start"><button class="btn btn-ghost" id="tambah-ketua" type="button">${icon('plus', 18)} Tambah ketua</button></div>
      <p class="ferr" role="alert"></p>
      <div class="mact"><button class="btn btn-primary" id="simpan-ketua">Simpan daftar ketua</button></div></section>

    <section class="card pset" id="s-teks"><h2>Teks di SK</h2>
      <div class="fgrid">
        ${lab('Memperhatikan: Guru / Karyawan', `<textarea id="mg" rows="3">${esc(s.memperhatikan_tentang.GURU)}</textarea>`, 'Bisa ditimpa per SK saat membuat SK.', 'full')}
        ${lab('Memperhatikan: Kepala Sekolah', `<textarea id="mk" rows="3">${esc(s.memperhatikan_tentang.KEPSEK)}</textarea>`, '', 'full')}
        ${lab('Memperhatikan: Manager Yayasan', `<textarea id="mm" rows="3">${esc(s.memperhatikan_tentang.MANAGER || '')}</textarea>`, '', 'full')}
        ${lab('Mengingat (satu poin per baris)', `<textarea id="mi" rows="7">${esc(s.mengingat.join('\n'))}</textarea>`, '', 'full')}
        ${lab('Tembusan (satu per baris)', `<textarea id="tb" rows="4">${esc(s.tembusan.join('\n'))}</textarea>`, '', 'full')}
      </div>
      <p class="ferr" role="alert"></p>
      <div class="mact"><button class="btn btn-primary" id="simpan-teks">Simpan teks</button></div></section>`;

    const $ = (q) => view.querySelector(q);
    const errDi = (id) => $(`${id} .ferr`);

    // counter
    $('#simpan-counter').addEventListener('click', async (ev) => {
      const err = errDi('#s-counter');
      const c = { ...(A.counters || {}) };
      for (const el of view.querySelectorAll('[data-key]')) {
        if (cekCounter('GURU', 2026, el.value)) return salah(err, `Nomor ${el.getAttribute('aria-label')} salah. Isi angka bulat dari 0.`);
        c[el.dataset.key] = Number(el.value);
      }
      const n = $('#cn').value;
      if (n !== '') {
        const m = cekCounter($('#cj').value, $('#ct').value, n);
        if (m) return salah(err, m);
        c[keCounterKey($('#cj').value, Number($('#ct').value))] = Number(n);
      }
      if (await simpan('counters', c, ev.currentTarget, err)) gambar();
    });

    // format nomor
    const contoh = () => {
      const m = cekNomorFormat($('#np').value.trim(), $('#ns').value.trim());
      $('#contoh').innerHTML = m ? esc(m) : `Contoh nomor: <b>${esc(formatNomor({ jenis: 'GURU', urut: 64, bulan: 7, tahun: 2026, romawi: true }, { prefix: $('#np').value.trim(), singkatan: $('#ns').value.trim() }))}</b>`;
    };
    $('#np').addEventListener('input', contoh); $('#ns').addEventListener('input', contoh); contoh();
    $('#simpan-nomor').addEventListener('click', async (ev) => {
      const err = errDi('#s-nomor'); const p = $('#np').value.trim(), sg = $('#ns').value.trim();
      const m = cekNomorFormat(p, sg); if (m) return salah(err, m);
      await simpan('nomor', { ...nomor, prefix: p, singkatan: sg }, ev.currentTarget, err);
    });

    // unit
    $('#simpan-unit').addEventListener('click', async (ev) => {
      const err = errDi('#s-unit'); const btn = ev.currentTarget;
      const peta = { ...(A.unit || {}) };
      view.querySelectorAll('[data-u]').forEach((el) => { const u = el.dataset.u; peta[u] = { ...(peta[u] || { lokasi: 'TENGGARONG SEBERANG' }), [el.dataset.f]: el.value.trim() }; });
      const baru = $('#nu').value.trim().toUpperCase();
      let units = A.units;
      if (baru || $('#nun').value.trim()) {
        const m = cekUnitBaru(baru, A.units); if (m) return salah(err, m);
        if (!$('#nun').value.trim()) return salah(err, 'Isi nama lengkap unit baru.');
        peta[baru] = { nama: $('#nun').value.trim(), lokasi: $('#nul').value.trim() || 'TENGGARONG SEBERANG' };
        units = [...A.units, baru];
      }
      for (const u of units) if (!(peta[u] && peta[u].nama)) return salah(err, `Isi nama lengkap untuk ${u}.`);
      if (units.length !== A.units.length) {
        if (!(await simpan('units', units, btn, err))) return;
        ctx.settings.allowedUnits = [...units];
      }
      if (await simpan('unit', peta, btn, err)) gambar();
    });

    // kop
    $('#simpan-kop').addEventListener('click', async (ev) => {
      const err = errDi('#s-kop'); const btn = ev.currentTarget;
      const y = { ...s.yayasan };
      view.querySelectorAll('#s-kop [data-k]').forEach((el) => { y[el.dataset.k] = el.value.trim(); });
      if (!y.nama || !$('#kn').value.trim()) return salah(err, 'Nama yayasan dan nama ketua wajib diisi.');
      if (!(await simpan('yayasan', y, btn, err))) return;
      await simpan('ketua', { nama: $('#kn').value.trim(), jabatan: $('#kj').value.trim() || 'Ketua Yayasan' }, btn, err);
    });

    // ketua
    $('#tambah-ketua').addEventListener('click', () => { $('#klist').insertAdjacentHTML('beforeend', ketuaBaris()); $('#klist .krow:last-child input').focus(); });
    $('#klist').addEventListener('click', (ev) => { const b = ev.target.closest('[data-hapus-ketua]'); if (b) b.closest('.krow').remove(); });
    $('#simpan-ketua').addEventListener('click', async (ev) => {
      const err = errDi('#s-ketua');
      const daftar = [...view.querySelectorAll('#klist .krow')].map((r) => Object.fromEntries([...r.querySelectorAll('[data-kf]')].map((el) => [el.dataset.kf, el.value.trim()])))
        .sort((a, b) => String(a.mulai).localeCompare(String(b.mulai)));
      const m = cekKetuaDaftar(daftar); if (m) return salah(err, m);
      await simpan('ketua_daftar', daftar, ev.currentTarget, err);
    });

    // teks
    $('#simpan-teks').addEventListener('click', async (ev) => {
      const err = errDi('#s-teks'); const btn = ev.currentTarget;
      const mi = barisDariTeks($('#mi').value), tb = barisDariTeks($('#tb').value);
      if (!mi.length) return salah(err, 'Daftar Mengingat tidak boleh kosong.');
      if (!(await simpan('memperhatikan_tentang', { GURU: $('#mg').value.trim(), KEPSEK: $('#mk').value.trim(), MANAGER: $('#mm').value.trim() }, btn, err))) return;
      if (!(await simpan('mengingat', mi, btn, err))) return;
      await simpan('tembusan', tb, btn, err);
    });
  }
  gambar();
}
