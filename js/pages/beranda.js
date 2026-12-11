import * as api from '../api.js';
import { hitungBeranda } from '../stats.js';
import { esc, icon, tglPendek, tglHariIni, namaDepan } from '../ui.js';

export const skeleton = `
  <div class="skel" style="height:190px;border-radius:28px"></div>
  <div class="stats">${'<div class="skel" style="height:112px"></div>'.repeat(4)}</div>
  <div class="grid2"><div class="skel" style="height:260px"></div><div class="skel" style="height:260px"></div></div>`;

const WARNA = { TERBIT: '#F97316', DATA_AWAL: '#FBBF24', DRAFT: '#D6C2AA' };
const NAMA = { TERBIT: 'Terbit', DATA_AWAL: 'Data awal', DRAFT: 'Draft' };

function inisial(nama) {
  const p = String(nama).replace(/,.*$/, '').trim().split(/\s+/);
  return ((p[0] || '')[0] || '') + ((p[1] || '')[0] || '');
}

export async function render({ user, settings, today, pending }) {
  const [karyawan, kontrak] = await Promise.all([api.daftar('karyawan.list'), api.daftar('kontrak.list')]);
  const units = settings.allowedUnits;
  const s = hitungBeranda({ karyawan, kontrak, units, today });
  const jabatan = user.role === 'SUPER' ? 'Admin utama, semua unit' : `Admin unit ${units.join(', ')}`;
  const max = Math.max(1, ...s.perUnit.map((u) => u.aktif));
  const totalSK = s.status.TERBIT + s.status.DATA_AWAL + s.status.DRAFT;
  let a = 0;
  const potong = ['TERBIT', 'DATA_AWAL', 'DRAFT'].map((k) => {
    const dari = totalSK ? (a / totalSK) * 360 : 0; a += s.status[k];
    return `${WARNA[k]} ${dari}deg ${totalSK ? (a / totalSK) * 360 : 0}deg`;
  }).join(', ');

  const perhatianTotal = s.segera + s.berakhir;
  const baris = s.perhatian.slice(0, 6).map((p) => {
    const pill = p.jenis === 'berakhir' ? `<span class="pill bad">${icon('alert', 14)} Berakhir ${Math.abs(p.sisa)} hari lalu</span>`
      : p.jenis === 'segera' ? `<span class="pill warn">${icon('clock', 14)} Sisa ${p.sisa} hari, ${tglPendek(p.akhir)}</span>`
      : `<span class="pill info">Belum punya SK</span>`;
    return `<div class="row"><span class="av" style="width:36px;height:36px;font-size:13px">${esc(inisial(p.nama).toUpperCase())}</span><div style="min-width:0"><div class="nm">${esc(p.nama)}</div><div class="un">${esc(p.unit)}</div></div>${pill}</div>`;
  }).join('');

  return `
  <section class="hero">
    <div>
      <h2>Selamat datang, ${esc(namaDepan(user.nama))}</h2>
      <p>${s.aktif} karyawan aktif di ${units.length} unit. ${perhatianTotal ? `${perhatianTotal} kontrak perlu perhatian.` : 'Semua kontrak aman untuk 60 hari ke depan.'}</p>
      <div class="chips"><span class="chip">${esc(jabatan)}</span><span class="chip">${esc(tglHariIni(today))}</span></div>
    </div>
    <a class="btn btn-white" href="#/sk-karyawan">${icon('plus', 18)} Buat SK baru</a>
    <img class="seal" src="assets/logo.png" alt="">
  </section>

  ${user.role === 'SUPER' && pending ? `<div class="approve">${icon('shield', 24)}<p>${pending} admin unit menunggu persetujuanmu</p><a class="btn" href="#/persetujuan">Tinjau</a></div>` : ''}

  <section class="stats" aria-label="Ringkasan">
    <div class="card stat"><span class="ico">${icon('users')}</span><span class="lab">Karyawan aktif</span><span class="val num">${s.aktif}</span><span class="note">${s.keluar} sudah keluar</span></div>
    <div class="card stat"><span class="ico">${icon('filecheck')}</span><span class="lab">SK terbit tahun ini</span><span class="val num">${s.terbitTahunIni}</span><span class="note">${s.status.DATA_AWAL} masih data awal</span></div>
    <div class="card stat"><span class="ico">${icon('pen')}</span><span class="lab">Draft menunggu terbit</span><span class="val num">${s.status.DRAFT}</span><span class="note">${user.role === 'SUPER' ? 'Tinjau lalu terbitkan' : 'Diterbitkan admin utama'}</span></div>
    <div class="card stat ${perhatianTotal ? 'warn' : ''}"><span class="ico">${icon('clock')}</span><span class="lab">Kontrak perlu perhatian</span><span class="val num">${perhatianTotal}</span><span class="note">${s.segera} segera habis, ${s.berakhir} sudah berakhir</span></div>
  </section>

  <section class="grid2">
    <div class="card">
      <h3>Karyawan aktif per unit</h3>
      <p class="hint">Yang sudah keluar tidak dihitung.</p>
      <div class="bars">${s.perUnit.map((u) => `<div class="bar-row"><span>${esc(u.unit)}</span><div class="bar" role="img" aria-label="${esc(u.unit)} ${u.aktif} karyawan"><i style="width:${(u.aktif / max) * 100}%"></i></div><span class="n num">${u.aktif}</span></div>`).join('')}</div>
    </div>
    <div class="card">
      <h3>Status SK</h3>
      <p class="hint">Semua SK yang tercatat.</p>
      <div class="donut-wrap">
        <div class="donut" style="background:conic-gradient(${totalSK ? potong : 'var(--line) 0 360deg'})" role="img" aria-label="${totalSK} SK"><div><span><b class="num">${totalSK}</b>SK</span></div></div>
        <div class="legend">${['TERBIT', 'DATA_AWAL', 'DRAFT'].map((k) => `<div><i style="background:${WARNA[k]}"></i>${NAMA[k]}<b class="num">${s.status[k]}</b></div>`).join('')}</div>
      </div>
    </div>
  </section>

  <section class="card" style="margin-top:16px">
    <h3>Kontrak yang perlu perhatian</h3>
    <p class="hint">Karyawan aktif dengan SK yang habis dalam 60 hari, sudah berakhir, atau belum punya SK.</p>
    ${baris ? `<div class="list">${baris}</div>${s.perhatian.length > 6 ? `<p class="hint" style="margin-top:12px">Dan ${s.perhatian.length - 6} lainnya. Daftar lengkap ada di halaman Karyawan.</p>` : ''}`
      : `<div class="empty"><b>Semua aman</b>Tidak ada kontrak yang habis dalam 60 hari.</div>`}
  </section>`;
}
