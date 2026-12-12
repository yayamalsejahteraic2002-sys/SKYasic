import * as api from '../api.js';
import { filterKaryawan, nilaiUnik, validasiKaryawan, nipyGanda, inisial } from '../karyawan-util.js';
import { statusKontrak } from '../stats.js';
import { saring, opsi, urutBanyak, KOLOM_KARYAWAN, URUT_KARYAWAN_AWAL } from '../filter-util.js';
import { pasangFilter, muatState } from '../filter-ui.js';
import { esc, icon, tglPendek, toast, bukaModal } from '../ui.js';

const STATUS_BAWAAN = ['GURU TETAP YAYASAN', 'GURU TIDAK TETAP YAYASAN', 'KARYAWAN TETAP YAYASAN', 'KARYAWAN TIDAK TETAP YAYASAN'];
const BATAS = 100;

const skeleton = `<div class="skel" style="height:120px"></div><div class="skel" style="height:420px;margin-top:16px"></div>`;

function pillKontrak(s) {
  if (s.jenis === 'ok') return `<span class="pill ok">${icon('check', 14)} Sampai ${tglPendek(s.akhir)}</span>`;
  if (s.jenis === 'segera') return `<span class="pill warn">${icon('clock', 14)} Sisa ${s.sisa} hari</span>`;
  if (s.jenis === 'berakhir') return `<span class="pill bad">${icon('alert', 14)} Berakhir ${tglPendek(s.akhir)}</span>`;
  return `<span class="pill info">Belum punya SK</span>`;
}
const pillAktif = (k) => (k.aktif === 'N' ? `<span class="pill mute">Keluar${k.tgl_keluar ? ' ' + tglPendek(k.tgl_keluar) : ''}</span>` : '');

export async function mount(view, ctx) {
  view.innerHTML = skeleton;
  let data, kontrak, fl;
  try {
    [data, kontrak] = await Promise.all([
      api.daftar('karyawan.list', { onBaru: (d) => { data = d; if (view.isConnected) { gambar(); fl?.segar(); } } }),
      api.daftar('kontrak.list', { onBaru: (d) => { kontrak = d; if (view.isConnected) gambar(); } }),
    ]);
  } catch (e) {
    if (ctx.tangani(e)) return;
    view.innerHTML = `<div class="card soon"><div class="badge">${icon('alert', 36)}</div><h2>Data belum bisa dimuat</h2><p>${esc(e.message)}</p><p style="margin-top:16px"><button class="btn btn-primary" id="ulang">Coba lagi</button></p></div>`;
    view.querySelector('#ulang').addEventListener('click', () => mount(view, ctx));
    return;
  }
  const units = ctx.settings.allowedUnits;
  const adminUtama = ctx.user.role === 'SUPER';
  const F = { q: '', unit: '', status: 'aktif' };
  const ST = muatState('karyawan', KOLOM_KARYAWAN, URUT_KARYAWAN_AWAL);
  const AMBIL = { jabatan: (k) => String(k.jabatan || '').trim(), pendidikan: (k) => String(k.pendidikan || '').trim() };
  const dasar = () => filterKaryawan(data, F);
  const FILTER = [
    { id: 'jabatan', label: 'Jabatan', cari: true, opsi: () => opsi(dasar(), ST.pilih, AMBIL, 'jabatan') },
    { id: 'pendidikan', label: 'Pendidikan terakhir', opsi: () => opsi(dasar(), ST.pilih, AMBIL, 'pendidikan') },
  ];

  view.innerHTML = `
    <div class="page-actions"><span class="sp"></span><button class="btn btn-primary" id="tambah">${icon('plus', 18)} Tambah karyawan</button></div>
    <section class="card toolbar" aria-label="Cari dan saring">
      <div class="toolrow">
        <label class="search"><span class="sr">Cari karyawan</span>${icon('users', 18)}<input id="cari" type="search" placeholder="Cari nama, NIPY, atau jabatan" autocomplete="off"></label>
        <div class="seg" id="segStatus" role="group" aria-label="Status karyawan">
          <button type="button" data-v="aktif" aria-pressed="true" class="g">Aktif</button><button type="button" data-v="keluar" aria-pressed="false">Keluar</button><button type="button" data-v="semua" aria-pressed="false">Semua</button>
        </div>
      </div>
      <div id="ftools"></div>
      ${units.length > 1 ? `<div class="seg" id="segUnit" role="group" aria-label="Unit"><button type="button" data-v="" aria-pressed="true" class="g">Semua unit</button>${units.map((u) => `<button type="button" data-v="${esc(u)}" aria-pressed="false">${esc(u)}</button>`).join('')}</div>` : ''}
    </section>
    <div class="count" id="hitung" aria-live="polite"></div>
    <section class="card" id="daftar" style="padding:8px 12px"></section>`;

  const daftar = view.querySelector('#daftar');

  const th = (k, t) => {
    const u = ST.urut[0], on = u && u.k === k;
    return `<th class="srt" data-urut="${k}" tabindex="0" role="columnheader button" aria-sort="${on ? (u.d === 'asc' ? 'ascending' : 'descending') : 'none'}" title="Klik untuk mengurutkan">${t}${on ? `<span class="pnl">${u.d === 'asc' ? '↑' : '↓'}</span>` : ''}</th>`;
  };

  function gambar() {
    const hasil = urutBanyak(saring(dasar(), ST.pilih, AMBIL), ST.urut, KOLOM_KARYAWAN);
    const adaSaring = F.q || F.unit || F.status !== 'aktif' || (fl && fl.jumlahAktif());
    const tampil = hasil.slice(0, BATAS);
    view.querySelector('#hitung').textContent = hasil.length === data.length ? `${hasil.length} karyawan` : `${hasil.length} dari ${data.length} karyawan`;
    if (!hasil.length) {
      daftar.innerHTML = `<div class="empty" style="margin:12px 4px"><b>${adaSaring ? 'Tidak ada yang cocok' : 'Belum ada karyawan di sini'}</b>${adaSaring ? 'Coba kata lain atau lepas sebagian filter.' : 'Tambah karyawan pertama dengan tombol di atas.'}${adaSaring ? '<p style="margin-top:12px"><button class="btn btn-ghost" id="hapusF" type="button">Hapus semua filter</button></p>' : ''}</div>`;
      return;
    }
    const st = (k) => statusKontrak(k.id, kontrak, ctx.today);
    daftar.innerHTML = `
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr>${th('nama', 'Nama')}${th('jabatan', 'Jabatan')}${th('unit', 'Unit')}${th('masuk', 'Masuk')}<th>Kontrak</th></tr></thead>
        <tbody>${tampil.map((k) => `<tr tabindex="0" data-id="${esc(k.id)}" aria-label="Buka ${esc(k.nama)}">
          <td><div class="who2"><span class="av" style="width:40px;height:40px;font-size:14px">${esc(inisial(k.nama))}</span><div style="min-width:0"><b>${esc(k.nama)}</b><span class="s num">NIPY ${esc(k.nipy || '-')}</span></div></div></td>
          <td>${esc(k.jabatan || '-')}</td><td><span class="unit-tag">${esc(k.unit)}</span></td><td>${tglPendek(k.tgl_mulai_tugas)}</td>
          <td>${k.aktif === 'N' ? pillAktif(k) : pillKontrak(st(k))}</td></tr>`).join('')}</tbody></table></div>
      <div class="cards">${tampil.map((k) => `<div class="kcard" tabindex="0" role="button" data-id="${esc(k.id)}" aria-label="Buka ${esc(k.nama)}">
          <span class="av" style="width:44px;height:44px;font-size:15px">${esc(inisial(k.nama))}</span>
          <div style="min-width:0"><b>${esc(k.nama)}</b><div class="meta">${esc(k.jabatan || '-')} <span class="unit-tag" style="margin-left:4px">${esc(k.unit)}</span></div>${k.aktif === 'N' ? pillAktif(k) : pillKontrak(st(k))}</div></div>`).join('')}</div>
      ${hasil.length > BATAS ? `<p class="count" style="text-align:center">Menampilkan ${BATAS} pertama. Persempit pencarian untuk melihat sisanya.</p>` : ''}`;
  }

  // ----- detail -----
  function riwayatHtml(k) {
    const sk = kontrak.filter((s) => s.karyawan_id === k.id).sort((a, b) => (b.mulai || '').localeCompare(a.mulai || ''));
    if (!sk.length) return `<div class="note">Belum ada SK untuk karyawan ini.</div>`;
    const NAMA = { TERBIT: ['ok', 'Terbit'], DATA_AWAL: ['warn', 'Data awal'], DRAFT: ['info', 'Draft'] };
    return sk.map((s) => `<div class="skrow"><span class="no num">${s.nomor ? esc(s.nomor) : 'Belum bernomor'}</span><span class="pill ${NAMA[s.status][0]}">${NAMA[s.status][1]}</span><span class="masa">${s.jenis === 'KEPSEK' ? 'Kepala Sekolah, ' : ''}${tglPendek(s.mulai)} sampai ${tglPendek(s.akhir)}</span></div>`).join('');
  }
  function buka(id) {
    const k = data.find((x) => x.id === id);
    if (!k) return;
    const s = statusKontrak(k.id, kontrak, ctx.today);
    const dlg = bukaModal('Data karyawan', `
      <div class="dhead"><span class="av">${esc(inisial(k.nama))}</span><div><b>${esc(k.nama)}</b>${k.aktif === 'N' ? pillAktif(k) : pillKontrak(s)}</div></div>
      <dl class="dgrid">
        <div><dt>Tempat, tanggal lahir</dt><dd>${esc(k.tempat_lahir || '-')}, ${tglPendek(k.tgl_lahir)}</dd></div>
        <div><dt>Pendidikan terakhir</dt><dd>${esc(k.pendidikan || '-')}</dd></div>
        <div><dt>NIPY</dt><dd class="num">${esc(k.nipy || '-')}</dd></div>
        <div><dt>Jabatan</dt><dd>${esc(k.jabatan || '-')}</dd></div>
        <div><dt>Unit</dt><dd>${esc(k.unit)}</dd></div>
        <div><dt>Status</dt><dd>${esc(k.status_guru || '-')}</dd></div>
        <div><dt>Mulai tugas</dt><dd>${tglPendek(k.tgl_mulai_tugas)}</dd></div>
        ${k.aktif === 'N' ? `<div><dt>Tanggal keluar</dt><dd>${k.tgl_keluar ? tglPendek(k.tgl_keluar) : 'Belum diisi'}</dd></div>` : ''}
      </dl>
      <h3 class="sec">Riwayat SK</h3>${riwayatHtml(k)}
      <div class="mact">
        ${adminUtama ? (k.aktif === 'N' ? `<button class="btn btn-ghost" id="aktifkan">Aktifkan lagi</button>` : `<button class="btn btn-ghost" id="keluarkan">Tandai keluar</button>`) : ''}
        <button class="btn btn-primary" id="ubah">${icon('pen', 18)} Ubah data</button>
      </div>`);
    dlg.querySelector('#ubah').addEventListener('click', () => { dlg.close(); form(k); });
    dlg.querySelector('#keluarkan')?.addEventListener('click', () => { dlg.close(); formKeluar(k); });
    dlg.querySelector('#aktifkan')?.addEventListener('click', async (ev) => {
      ev.target.disabled = true;
      await simpan({ ...k, aktif: 'Y', tgl_keluar: '' }, () => dlg.close(), `${k.nama} diaktifkan lagi`);
      ev.target.disabled = false;
    });
  }

  async function simpan(rec, tutup, pesan) {
    try {
      const baru = await api.call('karyawan.save', { data: rec });
      const i = data.findIndex((x) => x.id === baru.id);
      if (i >= 0) data[i] = baru; else data.push(baru);
      toast(pesan || 'Karyawan disimpan', 'ok');
      tutup && tutup();
      gambar(); fl?.segar();
      return baru;
    } catch (e) {
      if (ctx.tangani(e)) return null;
      toast(e.message, 'error');
      return null;
    }
  }

  // ----- form tambah / ubah -----
  function form(k) {
    const baru = !k;
    const v = k || { unit: units.length === 1 ? units[0] : '' };
    const dl = (id, arr) => `<datalist id="${id}">${arr.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
    const dlg = bukaModal(baru ? 'Tambah karyawan' : 'Ubah data karyawan', `
      <form id="f" novalidate>
        <div class="fgrid">
          <label class="fld full"><span>Nama lengkap dan gelar</span><input name="nama" value="${esc(v.nama || '')}" autocomplete="off" required></label>
          <label class="fld"><span>Tempat lahir</span><input name="tempat_lahir" value="${esc(v.tempat_lahir || '')}" autocomplete="off"></label>
          <label class="fld"><span>Tanggal lahir</span><input type="date" name="tgl_lahir" value="${esc(v.tgl_lahir || '')}"></label>
          <label class="fld"><span>Pendidikan terakhir</span><input name="pendidikan" list="dl-pend" value="${esc(v.pendidikan || '')}" autocomplete="off"></label>
          <label class="fld"><span>NIPY</span><input name="nipy" inputmode="numeric" value="${esc(v.nipy || '')}" autocomplete="off"></label>
          <label class="fld"><span>Jabatan</span><input name="jabatan" list="dl-jab" value="${esc(v.jabatan || '')}" autocomplete="off"></label>
          <label class="fld"><span>Unit</span><select name="unit">${units.length > 1 || !v.unit ? '<option value="">Pilih unit</option>' : ''}${units.map((u) => `<option ${u === v.unit ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select></label>
          <label class="fld"><span>Status guru</span><input name="status_guru" list="dl-status" value="${esc(v.status_guru || '')}" autocomplete="off"></label>
          <label class="fld"><span>Tanggal mulai tugas</span><input type="date" name="tgl_mulai_tugas" value="${esc(v.tgl_mulai_tugas || '')}"></label>
        </div>
        ${dl('dl-pend', nilaiUnik(data, 'pendidikan'))}${dl('dl-jab', nilaiUnik(data, 'jabatan'))}${dl('dl-status', nilaiUnik(data, 'status_guru', STATUS_BAWAAN))}
        <p class="fwarn" id="fwarn" role="status"></p>
        <p class="ferr" id="ferr" role="alert"></p>
        <div class="mact"><button type="button" class="btn btn-ghost" data-close>Batal</button><button type="submit" class="btn btn-primary" id="kirim">Simpan</button></div>
      </form>`);
    const f = dlg.querySelector('#f');
    const ferr = dlg.querySelector('#ferr');
    const fwarn = dlg.querySelector('#fwarn');
    f.elements.nipy.addEventListener('input', () => {
      const dup = nipyGanda(data, f.elements.nipy.value, k && k.id);
      fwarn.textContent = dup ? `NIPY ini sudah dipakai ${dup.nama}. Pastikan tidak salah ketik.` : '';
      fwarn.classList.toggle('on', !!dup);
    });
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const isi = Object.fromEntries(new FormData(f).entries());
      Object.keys(isi).forEach((x) => { isi[x] = String(isi[x]).trim(); });
      const err = validasiKaryawan(isi, units);
      f.querySelectorAll('input,select').forEach((el) => el.removeAttribute('aria-invalid'));
      if (err.length) {
        ferr.textContent = err.join(' ');
        ferr.classList.add('on');
        const salah = f.elements[!isi.nama ? 'nama' : !units.includes(isi.unit) ? 'unit' : 'nipy'];
        salah && salah.setAttribute('aria-invalid', 'true'); salah && salah.focus();
        return;
      }
      ferr.classList.remove('on');
      const btn = dlg.querySelector('#kirim'); btn.disabled = true; btn.textContent = 'Menyimpan';
      const rec = baru ? isi : { ...k, ...isi };
      const ok = await simpan(rec, () => dlg.close(), baru ? 'Karyawan ditambahkan' : 'Perubahan disimpan');
      if (!ok) { btn.disabled = false; btn.textContent = 'Simpan'; }
    });
    f.elements.nama.focus();
  }

  function formKeluar(k) {
    const dlg = bukaModal('Tandai keluar', `
      <form id="f" novalidate>
        <p><b>${esc(k.nama)}</b> akan disembunyikan dari daftar aktif. Semua SK lamanya tetap tersimpan dan bisa dicetak ulang.</p>
        <label class="fld" style="margin-top:16px"><span>Tanggal keluar</span><input type="date" name="tgl_keluar" value="${esc(ctx.today)}"></label>
        <p class="ferr" id="ferr" role="alert"></p>
        <div class="mact"><button type="button" class="btn btn-ghost" data-close>Batal</button><button type="submit" class="btn btn-primary">Tandai keluar</button></div>
      </form>`, { lebar: 480 });
    dlg.querySelector('#f').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const tgl = dlg.querySelector('[name=tgl_keluar]').value;
      if (!tgl) { const e = dlg.querySelector('#ferr'); e.textContent = 'Isi tanggal keluar.'; e.classList.add('on'); return; }
      await simpan({ ...k, aktif: 'N', tgl_keluar: tgl }, () => dlg.close(), `${k.nama} ditandai keluar`);
    });
  }

  // ----- kejadian -----
  let t;
  view.querySelector('#cari').addEventListener('input', (ev) => { clearTimeout(t); t = setTimeout(() => { F.q = ev.target.value; gambar(); }, 120); });
  const seg = (id, kunci) => {
    const el = view.querySelector(id);
    if (!el) return;
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      F[kunci] = b.dataset.v;
      el.querySelectorAll('button').forEach((x) => { const on = x === b; x.setAttribute('aria-pressed', on); x.classList.toggle('g', on); });
      gambar();
    });
  };
  seg('#segStatus', 'status'); seg('#segUnit', 'unit');
  fl = pasangFilter(view.querySelector('#ftools'), { kunci: 'karyawan', filter: FILTER, kolom: KOLOM_KARYAWAN, awal: URUT_KARYAWAN_AWAL, state: ST, onUbah: gambar });
  const urutKlik = (ev) => { const x = ev.target.closest('[data-urut]'); if (x) fl.klikKolom(x.dataset.urut); };
  daftar.addEventListener('click', (ev) => {
    if (ev.target.closest('#hapusF')) {
      F.q = ''; view.querySelector('#cari').value = '';
      view.querySelector('#segStatus [data-v="aktif"]')?.click(); view.querySelector('#segUnit [data-v=""]')?.click();
      fl.reset(); return;
    }
    urutKlik(ev);
  });
  daftar.addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[data-urut]')) { ev.preventDefault(); urutKlik(ev); } });
  view.querySelector('#tambah').addEventListener('click', () => form(null));
  const klik = (ev) => { const r = ev.target.closest('[data-id]'); if (r) buka(r.dataset.id); };
  daftar.addEventListener('click', klik);
  daftar.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { const r = ev.target.closest('[data-id]'); if (r) { ev.preventDefault(); buka(r.dataset.id); } } });
  gambar();
}
