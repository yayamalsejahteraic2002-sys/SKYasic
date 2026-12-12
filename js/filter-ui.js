// Komponen filter banyak pilihan + urutan bertingkat. Dipakai halaman SK dan Karyawan.
import { esc, icon } from './ui.js';
import { namaArah, rapikanUrut, klikKolom } from './filter-util.js';

const KUNCI = 'skyasic.filter.';

export function muatState(kunci, kolom, awal) {
  let s = {};
  try { s = JSON.parse(sessionStorage.getItem(KUNCI + kunci) || '{}'); } catch (e) { /* abaikan */ }
  const pilih = {};
  if (s.pilih && typeof s.pilih === 'object') Object.keys(s.pilih).forEach((id) => { if (Array.isArray(s.pilih[id]) && s.pilih[id].length) pilih[id] = s.pilih[id].map(String); });
  return { pilih, urut: rapikanUrut(s.urut, kolom, awal) };
}
function simpanState(kunci, st) {
  try { sessionStorage.setItem(KUNCI + kunci, JSON.stringify({ pilih: st.pilih, urut: st.urut })); } catch (e) { /* abaikan */ }
}

/**
 * host   : elemen kosong tempat tombol dan label filter digambar
 * cfg    : { kunci, filter:[{id,label,cari?,opsi:()=>[{v,label,n,on}]}], kolom, awal, state, onUbah }
 * return : { segar(), jumlahAktif() }
 */
export function pasangFilter(host, cfg) {
  const { kunci, filter, kolom, awal, state } = cfg;
  let buka = ''; // '', 'filter', 'urut'
  const cariTeks = {};
  host.classList.add('ftools');
  host.innerHTML = `
    <div class="frow">
      <button type="button" class="btn btn-ghost fbtn" data-buka="filter" aria-expanded="false" aria-controls="fpanel-${esc(kunci)}">${icon('filter', 18)}<span>Filter</span><b class="fbadge" hidden></b></button>
      <button type="button" class="btn btn-ghost fbtn" data-buka="urut" aria-expanded="false" aria-controls="fpanel-${esc(kunci)}">${icon('sort', 18)}<span>Urutkan</span><small class="fsum"></small></button>
      <button type="button" class="flink" data-hapus hidden>Hapus semua filter</button>
    </div>
    <div class="fchips" aria-label="Filter aktif"></div>
    <div class="fback" hidden></div>
    <div class="fpanel" id="fpanel-${esc(kunci)}" role="dialog" aria-label="Filter dan urutan" hidden></div>`;
  const $ = (s) => host.querySelector(s);
  const panel = $('.fpanel'), back = $('.fback');

  const aktifFilter = () => Object.values(state.pilih).reduce((n, a) => n + a.length, 0);
  const urutTeks = () => {
    const t = state.urut[0]; if (!t) return '';
    return `${kolom[t.k].label}, ${namaArah(kolom[t.k].tipe, t.d)}`;
  };

  function gambarBar() {
    const n = aktifFilter();
    const badge = $('.fbadge'); badge.hidden = !n; badge.textContent = n;
    $('[data-hapus]').hidden = !n;
    $('.fsum').textContent = urutTeks();
    host.querySelectorAll('[data-buka]').forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.buka === buka)));
    const chips = [];
    filter.forEach((f) => (state.pilih[f.id] || []).forEach((v) => {
      const o = f.opsi().find((x) => x.v === v);
      chips.push(`<button type="button" class="fchip on" data-lepas="${esc(f.id)}" data-v="${esc(v)}" aria-label="Lepas filter ${esc(f.label)} ${esc(o ? o.label : v)}"><span>${esc(f.label)}: ${esc(o ? o.label : v)}</span>${icon('x', 14)}</button>`);
    }));
    $('.fchips').innerHTML = chips.join('');
  }

  function gambarPanel() {
    const aktif = document.activeElement;
    const fokus = aktif && panel.contains(aktif) ? (aktif.dataset.cari || aktif.id || '') : '';
    const gulir = panel.scrollTop;
    if (buka === 'filter') {
      panel.innerHTML = `<div class="fhead"><b>Filter</b><button type="button" class="flink" data-hapus-panel>Hapus semua</button></div>
        <div class="fbody">${filter.map((f) => {
          const o = f.opsi();
          const kt = (cariTeks[f.id] || '').toLowerCase();
          const tampil = kt ? o.filter((x) => x.label.toLowerCase().includes(kt) || x.on) : o;
          return `<fieldset class="fgrp"><legend>${esc(f.label)}</legend>
            ${f.cari && o.length > 8 ? `<input class="fcari" type="search" data-cari="${esc(f.id)}" placeholder="Cari ${esc(f.label.toLowerCase())}" value="${esc(cariTeks[f.id] || '')}" autocomplete="off">` : ''}
            <div class="fchips2">${tampil.length ? tampil.map((x) => `<button type="button" class="fchip ${x.on ? 'on' : ''} ${x.n === 0 && !x.on ? 'dim' : ''}" data-f="${esc(f.id)}" data-v="${esc(x.v)}" aria-pressed="${x.on}"><span>${esc(x.label)}</span><i>${x.n}</i></button>`).join('') : '<span class="fkosong">Tidak ada pilihan</span>'}</div></fieldset>`;
        }).join('')}</div>
        <div class="ffoot"><button type="button" class="btn btn-primary" data-tutup>Selesai</button></div>`;
    } else if (buka === 'urut') {
      const baris = [0, 1, 2].map((i) => {
        const t = state.urut[i];
        const prev = i === 0 || state.urut[i - 1];
        return `<div class="urow"><span class="ulab">${i === 0 ? 'Pertama' : 'Lalu'}</span>
          <select data-ut="${i}" aria-label="Urutan ${i + 1}: kolom" ${prev ? '' : 'disabled'}><option value="">${i === 0 ? 'Bawaan' : '(tidak dipakai)'}</option>${Object.keys(kolom).map((k) => `<option value="${k}" ${t && t.k === k ? 'selected' : ''}>${esc(kolom[k].label)}</option>`).join('')}</select>
          <select data-ud="${i}" aria-label="Urutan ${i + 1}: arah" ${t ? '' : 'disabled'}>${['asc', 'desc'].map((d) => `<option value="${d}" ${t && t.d === d ? 'selected' : ''}>${namaArah(t ? kolom[t.k].tipe : 'tanggal', d)}</option>`).join('')}</select></div>`;
      });
      panel.innerHTML = `<div class="fhead"><b>Urutkan</b><button type="button" class="flink" data-reset-urut>Kembali ke bawaan</button></div>
        <div class="fbody"><p class="fnote">Pilih urutan utama, lalu urutan kedua untuk data yang sama. Judul kolom di tabel juga bisa diklik.</p>${baris.join('')}</div>
        <div class="ffoot"><button type="button" class="btn btn-primary" data-tutup>Selesai</button></div>`;
    }
    panel.scrollTop = gulir;
    if (fokus) { const el = panel.querySelector(`[data-cari="${fokus}"]`) || (fokus && panel.querySelector(`#${fokus}`)); if (el) { el.focus(); if (el.setSelectionRange) { const l = el.value.length; try { el.setSelectionRange(l, l); } catch (e) { /* abaikan */ } } } }
  }

  function tampilPanel(mode) {
    buka = buka === mode ? '' : mode;
    panel.hidden = !buka; back.hidden = !buka;
    document.body.classList.toggle('fterbuka', !!buka);
    if (buka) { gambarPanel(); (panel.querySelector('button.fchip, select:not([disabled])') || panel).focus?.(); }
    gambarBar();
  }
  const tutup = (kembali = true) => {
    if (!buka) return;
    const mode = buka; buka = ''; panel.hidden = true; back.hidden = true; document.body.classList.remove('fterbuka'); gambarBar();
    if (kembali) host.querySelector(`[data-buka="${mode}"]`)?.focus();
  };

  function ubah() { simpanState(kunci, state); cfg.onUbah(); gambarBar(); if (buka) gambarPanel(); }
  function hapusSemua() { Object.keys(state.pilih).forEach((k) => delete state.pilih[k]); Object.keys(cariTeks).forEach((k) => delete cariTeks[k]); ubah(); }

  host.addEventListener('click', (ev) => {
    const t = ev.target.closest('button'); if (!t) return;
    if (t.dataset.buka) return tampilPanel(t.dataset.buka);
    if (t.hasAttribute('data-hapus') || t.hasAttribute('data-hapus-panel')) return hapusSemua();
    if (t.hasAttribute('data-tutup')) return tutup();
    if (t.dataset.lepas) { state.pilih[t.dataset.lepas] = (state.pilih[t.dataset.lepas] || []).filter((x) => x !== t.dataset.v); if (!state.pilih[t.dataset.lepas].length) delete state.pilih[t.dataset.lepas]; return ubah(); }
    if (t.dataset.f) {
      const a = state.pilih[t.dataset.f] || [];
      const baru = a.includes(t.dataset.v) ? a.filter((x) => x !== t.dataset.v) : [...a, t.dataset.v];
      if (baru.length) state.pilih[t.dataset.f] = baru; else delete state.pilih[t.dataset.f];
      return ubah();
    }
    if (t.hasAttribute('data-reset-urut')) { state.urut = awal.map((x) => ({ ...x })); return ubah(); }
  });
  host.addEventListener('input', (ev) => {
    const c = ev.target.closest('[data-cari]'); if (c) { cariTeks[c.dataset.cari] = c.value; gambarPanel(); }
  });
  host.addEventListener('change', (ev) => {
    const s = ev.target;
    if (s.dataset.ut !== undefined) {
      const i = Number(s.dataset.ut), arah = state.urut[i] ? state.urut[i].d : 'asc';
      if (!s.value) state.urut.splice(i, 1);
      else {
        const lama = state.urut.map((x, j) => (j === i ? { k: s.value, d: arah } : x));
        // Kolom yang sama tidak boleh dipakai dua kali: tingkat lain dengan kolom itu dibuang.
        state.urut = lama.filter((x, j) => j === i || x.k !== s.value);
      }
      state.urut = state.urut.filter(Boolean).slice(0, 3);
      return ubah();
    }
    if (s.dataset.ud !== undefined) { state.urut[Number(s.dataset.ud)].d = s.value; return ubah(); }
  });
  back.addEventListener('click', () => tutup(false));
  host.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && buka) { ev.stopPropagation(); tutup(); } });
  document.addEventListener('pointerdown', (ev) => { if (buka && !host.contains(ev.target)) tutup(false); });

  gambarBar();
  return {
    segar() { gambarBar(); if (buka) gambarPanel(); },
    jumlahAktif: aktifFilter,
    klikKolom(k) { state.urut = klikKolom(state.urut, k); ubah(); },
    reset: hapusSemua,
  };
}
