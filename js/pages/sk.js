import * as api from '../api.js';
import { renderSK, DEFAULT_SETTINGS, ketuaUntuk } from '../templates.js';
import { qrPngDataUrl, qrDenganKeteranganPng, dataUrlKeBytes, alamatCek, KETERANGAN_QR } from '../qr.js';
import { keCounterKey } from '../nomor.js';
import { inisial } from '../karyawan-util.js';
import { NAMA_STATUS, NAMA_JENIS, UNIT_YAYASAN, HALAMAN_SK, karyawanUntukJenis, daftarTahun, tahunSK, masaTahunAjaran, tahunAjaranBerjalan, filterSK, hitungStatus, validasiSK, bolehUbah, namaBerkas, gabungSettings } from '../sk-util.js';
import { saring, opsi, urutBanyak, bulanSK, tahunAjaranSK, KOLOM_SK, URUT_SK_AWAL, NAMA_BULAN } from '../filter-util.js';
import { pasangFilter, muatState } from '../filter-ui.js';
import { buatDocx } from '../docx-sk.js';
import { buatPdfBase64 } from '../arsip.js';
import { esc, icon, tglPendek, toast, bukaModal } from '../ui.js';

const BATAS = 100;
const skeleton = `<div class="skel" style="height:120px"></div><div class="skel" style="height:420px;margin-top:16px"></div>`;
const abs = (p) => new URL(p, location.href).href;
const pill = (st) => { const [k, t] = NAMA_STATUS[st] || ['mute', st]; return `<span class="pill ${k}">${t}</span>`; };
const masa = (s) => `${tglPendek(s.mulai)} sampai ${tglPendek(s.akhir)}`;

export async function mount(view, ctx) {
  view.innerHTML = skeleton;
  const hal = ctx.halaman || HALAMAN_SK['sk-karyawan'];
  const JENIS = hal.jenis;
  let kar, sk;
  const baruKar = (d) => { kar = d; };
  let fl;
  const baruSk = (d) => { sk = d; if (view.isConnected) { gambar(); fl?.segar(); } };
  try {
    [kar, sk] = await Promise.all([api.daftar('karyawan.list', { onBaru: baruKar }), api.daftar('kontrak.list', { onBaru: baruSk })]);
  } catch (e) {
    if (ctx.tangani(e)) return;
    view.innerHTML = `<div class="card soon"><div class="badge">${icon('alert', 36)}</div><h2>Data belum bisa dimuat</h2><p>${esc(e.message)}</p><p style="margin-top:16px"><button class="btn btn-primary" id="ulang">Coba lagi</button></p></div>`;
    view.querySelector('#ulang').addEventListener('click', () => mount(view, ctx));
    return;
  }
  const S = gabungSettings(DEFAULT_SETTINGS, ctx.settings);
  const units = ctx.settings.allowedUnits.filter((u) => u !== UNIT_YAYASAN);
  const admin = ctx.user.role === 'SUPER';
  const F = { q: '', status: '', unit: '', jenis: JENIS };
  const ST = muatState(`sk-${JENIS}`, KOLOM_SK, URUT_SK_AWAL);
  const AMBIL = { terbit: tahunSK, bulan: bulanSK, berlaku: tahunAjaranSK, jabatan: (r) => String(r.jabatan || '').trim() };
  // Baris yang lolos pencarian, status, dan unit (dasar untuk menghitung pilihan filter).
  const dasar = () => filterSK(sk, { q: F.q, status: F.status, unit: F.unit, jenis: JENIS });

  view.innerHTML = `
    <div class="page-actions"><span class="sp"></span><button class="btn btn-primary" id="buat">${icon('plus', 18)} Buat SK</button></div>
    <section class="card toolbar" aria-label="Cari dan saring">
      <div class="toolrow">
        <label class="search"><span class="sr">Cari SK</span>${icon('filecheck', 18)}<input id="cari" type="search" placeholder="Cari nama, nomor SK, atau jabatan" autocomplete="off"></label>
        <div class="seg" id="segStatus" role="group" aria-label="Status SK"></div>
      </div>
      <div id="ftools"></div>
      ${JENIS !== 'MANAGER' && units.length > 1 ? `<div class="seg" id="segUnit" role="group" aria-label="Unit"><button type="button" data-v="" aria-pressed="true" class="g">Semua unit</button>${units.map((u) => `<button type="button" data-v="${esc(u)}" aria-pressed="false">${esc(u)}</button>`).join('')}</div>` : ''}
    </section>
    <div class="count" id="hitung" aria-live="polite"></div>
    <section class="card" id="daftar" style="padding:8px 12px"></section>`;
  const daftar = view.querySelector('#daftar');
  const hitung = view.querySelector('#hitung');
  const segStatus = view.querySelector('#segStatus');

  const urutDesc = (a, b) => b.localeCompare(a);
  const FILTER = [
    { id: 'terbit', label: 'Tahun terbit', opsi: () => opsi(dasar(), ST.pilih, AMBIL, 'terbit', { urut: urutDesc }) },
    { id: 'bulan', label: 'Bulan terbit', opsi: () => opsi(dasar(), ST.pilih, AMBIL, 'bulan', { label: (v) => NAMA_BULAN[Number(v)] || v, urut: (a, b) => Number(a) - Number(b) }) },
    { id: 'berlaku', label: 'Berlaku di tahun ajaran', opsi: () => opsi(dasar(), ST.pilih, AMBIL, 'berlaku', { urut: urutDesc }) },
    { id: 'jabatan', label: 'Jabatan', cari: true, opsi: () => opsi(dasar(), ST.pilih, AMBIL, 'jabatan') },
  ];
  function gambarSeg() {
    const h = hitungStatus(saring(sk.filter((r) => r.jenis === JENIS && (!F.unit || r.unit === F.unit)), ST.pilih, AMBIL));
    const o = [['', 'Semua', h.semua], ['DRAFT', 'Draft', h.DRAFT], ['DATA_AWAL', 'Data awal', h.DATA_AWAL], ['TERBIT', 'Terbit', h.TERBIT]];
    segStatus.innerHTML = o.map(([v, t, n]) => `<button type="button" data-v="${v}" aria-pressed="${F.status === v}" class="${F.status === v ? 'g' : ''}">${t} ${n}</button>`).join('');
  }

  const th = (k, t) => {
    const u = ST.urut[0], on = u && u.k === k;
    return `<th class="srt" data-urut="${k}" tabindex="0" role="columnheader button" aria-sort="${on ? (u.d === 'asc' ? 'ascending' : 'descending') : 'none'}" title="Klik untuk mengurutkan">${t}${on ? `<span class="pnl">${u.d === 'asc' ? '↑' : '↓'}</span>` : ''}</th>`;
  };

  function gambar() {
    gambarSeg();
    const hasil = urutBanyak(saring(dasar(), ST.pilih, AMBIL), ST.urut, KOLOM_SK);
    const tampil = hasil.slice(0, BATAS);
    const semua = sk.filter((r) => r.jenis === JENIS).length;
    hitung.textContent = `${hasil.length} dari ${semua} ${hal.label}`;
    const adaSaring = F.q || F.status || F.unit || (fl && fl.jumlahAktif());
    if (!tampil.length) {
      daftar.innerHTML = `<div class="empty" style="margin:12px 4px"><b>${adaSaring ? 'Tidak ada yang cocok' : `Belum ada ${hal.label}`}</b>${adaSaring ? 'Coba kata lain atau lepas sebagian filter.' : 'Buat SK pertama dengan tombol di atas.'}${adaSaring ? '<p style="margin-top:12px"><button class="btn btn-ghost" id="hapusF" type="button">Hapus semua filter</button></p>' : ''}</div>`;
      return;
    }
    daftar.innerHTML = `
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr>${th('nomor', 'Nomor SK')}${th('nama', 'Nama')}${th('unit', 'Unit')}${th('mulai', 'Masa kontrak')}<th>Status</th></tr></thead>
        <tbody>${tampil.map((r) => `<tr tabindex="0" data-id="${esc(r.id)}" aria-label="Buka SK ${esc(r.nama)}">
          <td class="num"><b>${r.nomor ? esc(r.nomor) : '<span style="color:var(--muted)">Belum bernomor</span>'}</b></td>
          <td><div class="who2"><span class="av" style="width:36px;height:36px;font-size:13px">${esc(inisial(r.nama))}</span><div style="min-width:0"><b>${esc(r.nama)}</b><span class="s">${r.jenis === 'KEPSEK' ? 'Kepala Sekolah' : esc(r.jabatan || '-')}</span></div></div></td>
          <td><span class="unit-tag">${esc(r.unit)}</span></td><td>${masa(r)}</td><td>${pill(r.status)}</td></tr>`).join('')}</tbody></table></div>
      <div class="cards">${tampil.map((r) => `<div class="kcard" tabindex="0" role="button" data-id="${esc(r.id)}" aria-label="Buka SK ${esc(r.nama)}">
          <span class="av" style="width:44px;height:44px;font-size:15px">${esc(inisial(r.nama))}</span>
          <div style="min-width:0"><b>${esc(r.nama)}</b><div class="meta num">${r.nomor ? esc(r.nomor) : 'Belum bernomor'}</div><div class="meta">${masa(r)} <span class="unit-tag" style="margin-left:4px">${esc(r.unit)}</span></div>${pill(r.status)}</div></div>`).join('')}</div>
      ${hasil.length > BATAS ? `<p class="count" style="text-align:center">Menampilkan ${BATAS} pertama. Persempit pencarian untuk melihat sisanya.</p>` : ''}`;
  }

  const galat = (e) => { if (ctx.tangani(e)) return; toast(e.message, 'error'); };
  function simpanLokal(baru) {
    const i = sk.findIndex((x) => x.id === baru.id);
    if (i >= 0) sk[i] = baru; else sk.push(baru);
    gambar(); fl?.segar();
  }

  // ----- pratinjau dan cetak -----
  const alamatQr = (r) => alamatCek(r.kode_cek, location.href);
  const htmlSK = (r, ttd) => renderSK({ ...(kar.find((k) => k.id === r.karyawan_id) || {}), ...r, nomor: r.nomor || '[nomor dibuat saat SK terbit]' }, S, {
    ttd: ttd === 'qr' && !r.kode_cek ? 'auto' : ttd,
    logoSrc: abs('assets/logo.png'), ttdBase: abs('assets/'),
    qrSrc: ttd === 'qr' && r.kode_cek ? qrPngDataUrl(alamatQr(r)) : '',
  });

  function cetak(r, ttd) {
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    const judulLama = document.title;
    const bersihkan = () => { document.title = judulLama; setTimeout(() => f.remove(), 500); };
    f.addEventListener('load', async () => {
      try { await Promise.all([...f.contentDocument.images].map((im) => (im.complete ? 1 : new Promise((ok) => { im.onload = im.onerror = ok; })))); } catch (e) { /* lanjut */ }
      document.title = namaBerkas(r);
      f.contentWindow.addEventListener('afterprint', bersihkan);
      f.contentWindow.focus();
      f.contentWindow.print();
      setTimeout(() => { if (document.title !== judulLama) bersihkan(); }, 60000);
    });
    f.srcdoc = htmlSK(r, ttd);
    document.body.appendChild(f);
  }

  let aktif = null; // detail SK yang sedang terbuka

  // ----- arsip Drive -----
  async function arsipkan(r) {
    const pdf = await buatPdfBase64(htmlSK(r, 'auto'));
    const h = await api.call('kontrak.arsip', { id: r.id, pdf_base64: pdf });
    simpanLokal({ ...r, arsip_file_id: h.arsip_file_id });
    if (aktif && aktif.id === r.id && aktif.dlg.open) { aktif.dlg.close(); buka(r.id); }
    return h;
  }
  const urlDrive = (r) => (r.arsip_file_id && !String(r.arsip_file_id).startsWith('demo-') ? `https://drive.google.com/file/d/${encodeURIComponent(r.arsip_file_id)}/view` : '');

  // ----- Word -----
  let pustakaDocx;
  const muatDocx = () => {
    if (window.docx) return Promise.resolve(window.docx);
    pustakaDocx ||= new Promise((ok, gagal) => {
      const el = document.createElement('script');
      el.src = 'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js';
      el.onload = () => ok(window.docx);
      el.onerror = () => { pustakaDocx = null; gagal(new Error('Pustaka Word gagal dimuat. Cek internet lalu coba lagi.')); };
      document.head.appendChild(el);
    });
    return pustakaDocx;
  };
  const baca = async (u) => new Uint8Array(await (await fetch(u)).arrayBuffer());
  async function unduhWord(r, ttd) {
    const D = await muatDocx();
    const ketua = ketuaUntuk(S, r.tgl_tetapkan);
    const aset = { logo: await baca('assets/logo.png'), logoWm: await baca('assets/logo-wm.png') };
    if (ttd === 'qr' && r.kode_cek) aset.qr = dataUrlKeBytes(qrDenganKeteranganPng(alamatQr(r), KETERANGAN_QR));
    else if (ttd !== 'blank') aset.ttd = await baca(`assets/${ketua.ttd}`);
    const data = { ...(kar.find((k) => k.id === r.karyawan_id) || {}), ...r, nomor: r.nomor || '' };
    const blob = await D.Packer.toBlob(buatDocx(D, data, S, aset, { ttd }));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `${namaBerkas(r)}.docx`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  function buka(id) {
    const r = sk.find((x) => x.id === id);
    if (!r) return;
    let ttd = 'auto';
    const bisaCetak = r.status !== 'DRAFT';
    const dlg = bukaModal(`SK ${r.nama}`, `
      <div class="dhead"><span class="av">${esc(inisial(r.nama))}</span><div><b class="num">${r.nomor ? esc(r.nomor) : 'Belum bernomor'}</b>${pill(r.status)} <span class="unit-tag">${esc(r.unit)}</span></div></div>
      <div class="note" style="margin:10px 0 14px">${r.status === 'DRAFT' ? 'Ini pratinjau. SK baru bisa dicetak setelah admin utama menerbitkannya.' : r.status === 'DATA_AWAL' ? 'SK lama dari data awal. Bisa dicetak ulang. Tidak dihitung untuk nomor berikutnya.' : 'SK sudah terbit dan terkunci. Cetak ulang kapan saja.'}</div>
      ${bisaCetak ? `<div class="seg" id="segTtd" role="group" aria-label="Tanda tangan" style="margin-bottom:14px"><button type="button" data-v="auto" aria-pressed="true" class="g">Tanda tangan digital</button><button type="button" data-v="blank" aria-pressed="false">Tanpa tanda tangan</button><button type="button" data-v="qr" aria-pressed="false">QR Code</button></div>` : ''}
      <div class="pv" id="pv"><iframe id="pvf" title="Pratinjau SK" tabindex="-1"></iframe></div>
      <div class="mact">
        ${bolehUbah(r, ctx.user.role) ? `<button class="btn btn-ghost" id="ubah">${icon('pen', 18)} Ubah</button>` : ''}
        ${admin && r.status !== 'TERBIT' ? `<button class="btn btn-ghost" id="terbit">${icon('check', 18)} Terbitkan</button>` : ''}
        ${admin && r.status === 'TERBIT' ? (r.arsip_file_id
    ? (urlDrive(r) ? `<a class="btn btn-ghost" href="${urlDrive(r)}" target="_blank" rel="noopener">${icon('file', 18)} Buka arsip di Drive</a>` : `<span class="pill ok">Sudah diarsipkan</span>`)
    : `<button class="btn btn-ghost" id="arsip">${icon('file', 18)} Arsipkan ke Drive</button>`) : ''}
        ${bisaCetak ? `<button class="btn btn-ghost" id="word">${icon('file', 18)} Unduh Word</button>` : ''}
        ${bisaCetak ? `<button class="btn btn-primary" id="cetak">${icon('print', 18)} Cetak atau simpan PDF</button>` : ''}
      </div>`, { lebar: 920 });
    aktif = { id: r.id, dlg };
    const pv = dlg.querySelector('#pv'), fr = dlg.querySelector('#pvf');
    const W = 816, H = 1247; // F4 dalam piksel CSS (215.9 x 330 mm)
    fr.style.cssText = `width:${W}px;height:${H}px;border:0;transform-origin:0 0;background:#fff;display:block`;
    const skala = () => { const s = Math.min(1, pv.clientWidth / W); fr.style.transform = `scale(${s})`; pv.style.height = `${H * s}px`; };
    const gantiIsi = () => { fr.srcdoc = htmlSK(r, ttd).replace('</head>', '<style>@media screen{body{background:#fff}.page{margin:0;box-shadow:none}}</style></head>'); };
    gantiIsi(); skala();
    const ro = new ResizeObserver(skala); ro.observe(pv);
    dlg.addEventListener('close', () => ro.disconnect());
    dlg.querySelector('#segTtd')?.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      ttd = b.dataset.v;
      dlg.querySelectorAll('#segTtd button').forEach((x) => { const on = x === b; x.setAttribute('aria-pressed', on); x.classList.toggle('g', on); });
      gantiIsi();
    });
    dlg.querySelector('#cetak')?.addEventListener('click', () => cetak(r, ttd));
    dlg.querySelector('#arsip')?.addEventListener('click', async (ev) => {
      const b = ev.currentTarget; b.disabled = true; b.textContent = 'Menyimpan arsip';
      try { await arsipkan(r); toast('Arsip tersimpan di Drive', 'ok'); dlg.close(); buka(r.id); } catch (e) {
        b.disabled = false; b.innerHTML = `${icon('file', 18)} Arsipkan ke Drive`;
        if (!ctx.tangani(e)) toast(e.message, 'error');
      }
    });
    dlg.querySelector('#word')?.addEventListener('click', async (ev) => {
      const b = ev.currentTarget; const lama = b.innerHTML; b.disabled = true; b.textContent = 'Menyiapkan';
      try { await unduhWord(r, ttd); } catch (e) { toast(e.message, 'error'); }
      b.disabled = false; b.innerHTML = lama;
    });
    dlg.querySelector('#ubah')?.addEventListener('click', () => { dlg.close(); form(r); });
    dlg.querySelector('#terbit')?.addEventListener('click', () => { dlg.close(); terbitkan(r); });
  }

  // ----- form buat / ubah -----
  function form(r, awal = {}) {
    const baru = !r;
    const v = r || { jenis: JENIS, status: 'DRAFT', ...masaTahunAjaran(tahunAjaranBerjalan(ctx.today) + 1), ...awal };
    const pilihan = karyawanUntukJenis(kar, v.jenis).filter((k) => k.aktif !== 'N' || (r && r.karyawan_id === k.id)).sort((a, b) => a.nama.localeCompare(b.nama));
    const ta = tahunAjaranBerjalan(ctx.today);
    const opsiTa = [ta - 1, ta, ta + 1].map((y) => `<option value="${y}">${y}/${y + 1}</option>`).join('');
    const dlg = bukaModal(baru ? 'Buat SK' : 'Ubah SK', `
      <form id="f" novalidate>
        <div class="fgrid">
          <label class="fld full"><span>Karyawan</span><select name="karyawan_id" ${baru ? '' : 'disabled'}><option value="">Pilih karyawan</option>${pilihan.map((k) => `<option value="${esc(k.id)}" ${k.id === v.karyawan_id ? 'selected' : ''}>${esc(k.nama)} (${esc(k.unit)})</option>`).join('')}</select><small id="hint"></small></label>
          <label class="fld"><span>Jenis SK</span><span class="ro">${esc(NAMA_JENIS[v.jenis])}</span></label>
          <label class="fld"><span>Isi tanggal dari tahun ajaran</span><select id="ta"><option value="">Isi sendiri</option>${opsiTa}</select></label>
          <label class="fld"><span>Mulai</span><input type="date" name="mulai" value="${esc(v.mulai || '')}"></label>
          <label class="fld"><span>Sampai</span><input type="date" name="akhir" value="${esc(v.akhir || '')}"></label>
          <label class="fld"><span>Tanggal ditetapkan</span><input type="date" name="tgl_tetapkan" value="${esc(v.tgl_tetapkan || '')}"></label>
          <label class="fld"><span>Jabatan</span><input name="jabatan" value="${esc(v.jabatan || '')}" autocomplete="off"><small>Kosong = ikut data karyawan</small></label>
          <label class="fld full"><span>Hasil rapat yayasan (hari, tanggal)</span><input name="rapat" value="${esc(v.rapat || '')}" placeholder="Jum’at, 26 Juli 2026" autocomplete="off"></label>
          <label class="fld full"><span>Teks Memperhatikan</span><textarea name="memperhatikan_tentang" rows="3" placeholder="Kosong = pakai teks bawaan sesuai jenis SK">${esc(v.memperhatikan_tentang || '')}</textarea></label>
        </div>
        ${admin ? `<h3 class="sec">Khusus admin utama</h3>
        <div class="fgrid">
          <label class="fld"><span>Status</span><select name="status"><option value="DRAFT" ${v.status !== 'DATA_AWAL' ? 'selected' : ''}>Draft (nomor dibuat saat terbit)</option><option value="DATA_AWAL" ${v.status === 'DATA_AWAL' ? 'selected' : ''}>SK lama (data awal)</option></select></label>
          <label class="fld"><span>Nomor SK</span><input name="nomor" value="${esc(v.nomor || '')}" placeholder="01.01.064/SK/YASIC/XII/2026" autocomplete="off"><small>Isi hanya untuk SK lama. Kosong untuk SK baru.</small></label>
        </div>` : `<p class="note">Disimpan sebagai draft tanpa nomor. Admin utama yang menerbitkan.</p>`}
        <p class="ferr" id="ferr" role="alert"></p>
        <div class="mact"><button type="button" class="btn btn-ghost" data-close>Batal</button><button type="submit" class="btn btn-primary" id="kirim">Simpan</button></div>
      </form>`, { lebar: 720 });
    const f = dlg.querySelector('#f');
    const hint = dlg.querySelector('#hint');
    const ferr = dlg.querySelector('#ferr');
    const info = () => {
      const k = kar.find((x) => x.id === f.elements.karyawan_id.value);
      if (!k) { hint.textContent = ''; return; }
      const ada = sk.filter((x) => x.karyawan_id === k.id).sort((a, b) => String(b.akhir).localeCompare(String(a.akhir)))[0];
      hint.textContent = ada ? `SK terakhir sampai ${tglPendek(ada.akhir)}.` : 'Belum punya SK.';
      if (baru && !f.elements.jabatan.value) f.elements.jabatan.placeholder = k.jabatan || '';
    };
    f.elements.karyawan_id.addEventListener('change', info); info();
    dlg.querySelector('#ta').addEventListener('change', (ev) => {
      if (!ev.target.value) return;
      const m = masaTahunAjaran(ev.target.value);
      f.elements.mulai.value = m.mulai; f.elements.akhir.value = m.akhir; f.elements.tgl_tetapkan.value = m.tgl_tetapkan;
    });
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const isi = Object.fromEntries(new FormData(f).entries());
      Object.keys(isi).forEach((x) => { isi[x] = String(isi[x]).trim(); });
      if (!baru) isi.karyawan_id = r.karyawan_id;
      isi.jenis = v.jenis;
      const err = validasiSK(isi);
      if (err.length) { ferr.textContent = err.join(' '); ferr.classList.add('on'); return; }
      ferr.classList.remove('on');
      const btn = dlg.querySelector('#kirim'); btn.disabled = true; btn.textContent = 'Menyimpan';
      try {
        const hasil = await api.call('kontrak.save', { data: baru ? isi : { ...r, ...isi } });
        simpanLokal(hasil); dlg.close();
        toast(baru ? 'SK disimpan' : 'Perubahan disimpan', 'ok');
        buka(hasil.id);
      } catch (e) {
        btn.disabled = false; btn.textContent = 'Simpan';
        if (ctx.tangani(e)) return;
        ferr.textContent = e.message; ferr.classList.add('on');
      }
    });
    f.elements[baru ? 'karyawan_id' : 'mulai'].focus();
  }

  // ----- terbitkan -----
  function terbitkan(r) {
    const tahun = Number(String(r.tgl_tetapkan).slice(0, 4));
    const key = keCounterKey(r.jenis, tahun);
    const punyaNomor = !!r.nomor;
    const dlg = bukaModal('Terbitkan SK', `
      <form id="f" novalidate>
        <p><b>${esc(r.nama)}</b><br><span style="color:var(--muted)">${NAMA_JENIS[r.jenis]}, ${masa(r)}</span></p>
        <p class="note">Setelah terbit, SK terkunci dan tidak bisa diubah. Nomor dibuat otomatis.</p>
        ${punyaNomor ? `<div class="fgrid" style="margin-top:14px"><label class="fld full"><span>Nomor SK</span>
          <select name="pilih"><option value="lama">Pakai nomor yang ada: ${esc(r.nomor)}</option><option value="baru">Buat nomor baru otomatis</option></select></label></div>` : ''}
        <div id="hitungan" class="fgrid" style="margin-top:14px;display:none"><label class="fld full"><span>Nomor terakhir yang sudah terpakai (${NAMA_JENIS[r.jenis]}, ${tahun})</span><input name="terakhir" inputmode="numeric" placeholder="Contoh: 63"><small>Nomor berikutnya = angka ini + 1. Hanya ditanya sekali per jenis dan tahun.</small></label></div>
        <p class="ferr" id="ferr" role="alert"></p>
        <div class="mact"><button type="button" class="btn btn-ghost" data-close>Batal</button><button type="submit" class="btn btn-primary" id="kirim">${icon('check', 18)} Terbitkan</button></div>
      </form>`, { lebar: 520 });
    const f = dlg.querySelector('#f'), ferr = dlg.querySelector('#ferr'), btn = dlg.querySelector('#kirim');
    let perluCounter = false;
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      ferr.classList.remove('on');
      btn.disabled = true;
      try {
        if (perluCounter) {
          const n = Number(f.elements.terakhir.value);
          if (!Number.isInteger(n) || n < 0 || f.elements.terakhir.value.trim() === '') throw Object.assign(new Error('Isi angka bulat, mulai dari 0.'), { lokal: true });
          const counters = { ...(ctx.settings.counters || {}), [key]: n };
          await api.call('settings.set', { key: 'counters', value: counters });
          ctx.settings.counters = counters;
        }
        const baruNomor = !punyaNomor || (f.elements.pilih && f.elements.pilih.value === 'baru');
        const hasil = await api.call('kontrak.terbitkan', { id: r.id, buat_nomor_baru: punyaNomor && baruNomor });
        simpanLokal(hasil); dlg.close();
        toast(`SK terbit: ${hasil.nomor}`, 'ok');
        buka(hasil.id);
        toast('Menyimpan arsip ke Drive', 'info');
        arsipkan(hasil).then(() => { toast('Arsip tersimpan di Drive', 'ok'); }).catch((e) => {
          if (!ctx.tangani(e)) toast('Arsip belum tersimpan. Buka SK ini lalu tekan Arsipkan ke Drive.', 'error');
        });
      } catch (e) {
        btn.disabled = false;
        if (e.code === 'COUNTER_BELUM_DIATUR') {
          perluCounter = true;
          dlg.querySelector('#hitungan').style.display = 'grid';
          ferr.textContent = 'Nomor terakhir untuk jenis dan tahun ini belum diatur. Isi di bawah, lalu terbitkan lagi.';
          ferr.classList.add('on');
          f.elements.terakhir.focus();
          return;
        }
        if (!e.lokal && ctx.tangani(e)) return;
        ferr.textContent = e.message; ferr.classList.add('on');
      }
    });
  }

  // ----- kejadian -----
  let t;
  view.querySelector('#cari').addEventListener('input', (ev) => { clearTimeout(t); t = setTimeout(() => { F.q = ev.target.value; gambar(); }, 120); });
  segStatus.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; F.status = b.dataset.v; gambar(); });
  const segU = view.querySelector('#segUnit');
  segU?.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    F.unit = b.dataset.v;
    segU.querySelectorAll('button').forEach((x) => { const on = x === b; x.setAttribute('aria-pressed', on); x.classList.toggle('g', on); });
    gambar();
  });
  fl = pasangFilter(view.querySelector('#ftools'), { kunci: `sk-${JENIS}`, filter: FILTER, kolom: KOLOM_SK, awal: URUT_SK_AWAL, state: ST, onUbah: gambar });
  const urutKlik = (ev) => { const x = ev.target.closest('[data-urut]'); if (x) fl.klikKolom(x.dataset.urut); };
  daftar.addEventListener('click', (ev) => {
    if (ev.target.closest('#hapusF')) {
      F.q = ''; view.querySelector('#cari').value = '';
      F.status = ''; view.querySelector('#segUnit [data-v=""]')?.click();
      fl.reset(); return;
    }
    urutKlik(ev);
  });
  daftar.addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[data-urut]')) { ev.preventDefault(); urutKlik(ev); } });
  view.querySelector('#buat').addEventListener('click', () => form(null));
  const klik = (ev) => { const x = ev.target.closest('[data-id]'); if (x) buka(x.dataset.id); };
  daftar.addEventListener('click', klik);
  daftar.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { const x = ev.target.closest('[data-id]'); if (x) { ev.preventDefault(); buka(x.dataset.id); } } });
  gambar();
}
