// QR Code untuk cek keaslian SK. Pustaka ada di folder vendor (tanpa CDN).
import qrcode from './vendor/qrcode.js';

// Matriks gelap/terang. Level L (tautan pendek, modul lebih besar saat dicetak kecil).
export function qrMatrix(teks, level = 'L') {
  const q = qrcode(0, level);
  q.addData(String(teks));
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c)));
}

// SVG murni (tanpa DOM). margin = jumlah modul kosong di tepi (minimal 4 sesuai standar, 2 cukup untuk cetak).
export function qrSvg(teks, { margin = 2 } = {}) {
  const m = qrMatrix(teks);
  const n = m.length + margin * 2;
  let d = '';
  m.forEach((baris, r) => baris.forEach((gelap, c) => { if (gelap) d += `M${c + margin} ${r + margin}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

// PNG data URL lewat canvas (peramban). Dipakai untuk cetak, PDF arsip, dan Word.
export function qrPngDataUrl(teks, { piksel = 10, margin = 2 } = {}) {
  const m = qrMatrix(teks);
  const n = m.length + margin * 2;
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = n * piksel;
  const g = kanvas.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, kanvas.width, kanvas.height);
  g.fillStyle = '#000';
  m.forEach((baris, r) => baris.forEach((gelap, c) => { if (gelap) g.fillRect((c + margin) * piksel, (r + margin) * piksel, piksel, piksel); }));
  return kanvas.toDataURL('image/png');
}

export function dataUrlKeBytes(u) {
  const b = atob(String(u).split(',')[1]);
  const o = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i);
  return o;
}

// Alamat halaman cek keaslian. Dipakai di QR dan ditampilkan sebagai tautan.
export function alamatCek(kode, dasar) {
  return `${String(dasar).split('#')[0]}#/cek/${encodeURIComponent(kode)}`;
}

// Gambar QR + keterangan di kanannya, dipakai di Word (62 x 20 mm). Hanya jalan di peramban.
export function qrDenganKeteranganPng(teks, keterangan, { piksel = 12 } = {}) {
  const m = qrMatrix(teks);
  const margin = 2, n = m.length + margin * 2;
  const tinggi = 20 * piksel, lebar = 62 * piksel;
  const kanvas = document.createElement('canvas');
  kanvas.width = lebar; kanvas.height = tinggi;
  const g = kanvas.getContext('2d');
  const sel = tinggi / n;
  g.fillStyle = '#fff'; g.fillRect(0, 0, tinggi, tinggi);
  g.fillStyle = '#000';
  m.forEach((baris, r) => baris.forEach((gelap, c) => { if (gelap) g.fillRect(Math.floor((c + margin) * sel), Math.floor((r + margin) * sel), Math.ceil(sel), Math.ceil(sel)); }));
  const ukuranFont = 2.4 * piksel;
  g.fillStyle = '#000'; g.font = `italic ${ukuranFont}px "Times New Roman", serif`; g.textBaseline = 'top';
  const x = tinggi + 2.2 * piksel, maks = lebar - x;
  const baris = []; let cur = '';
  keterangan.split(' ').forEach((k) => { const t = cur ? `${cur} ${k}` : k; if (g.measureText(t).width > maks && cur) { baris.push(cur); cur = k; } else cur = t; });
  if (cur) baris.push(cur);
  const lh = ukuranFont * 1.25, y0 = (tinggi - lh * baris.length) / 2;
  baris.forEach((b, i) => g.fillText(b, x, y0 + i * lh));
  return kanvas.toDataURL('image/png');
}

export const KETERANGAN_QR = 'Dokumen ini ditandatangani secara elektronik. Pindai QR Code untuk memeriksa keaslian.';
