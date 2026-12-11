// Template SK. renderSK(sk, settings, opts) -> string HTML lengkap, siap cetak ke F4.
// Tiga jenis: GURU (Guru/Karyawan), KEPSEK (Kepala Sekolah), MANAGER (Manager Yayasan).

export const DEFAULT_SETTINGS = {
  yayasan: {
    nama: 'YAYASAN AMAL SEJAHTERA INSAN CENDIKIA',
    lokasi: 'TENGGARONG SEBERANG – KUTAI KARTANEGARA',
    sk_kemenkumham: 'SK MENKUMHAM RI NOMOR AHU – AH.01.06-0029627 TAHUN 2021',
    akte: 'AKTE NOTARIS : BAKHTIAR, SH. No. 10 Tanggal 04 Nopember 2021',
    alamat: 'Jalan : Banggeris No.30 RT 33 Blok A Desa Bangun Rejo Kec. Tenggarong Seberang, Kab. Kukar',
    tempat_tetap: 'Tenggarong Seberang',
  },
  // ttd = nama berkas gambar tanda tangan + stempel di folder assets.
  ketua: { nama: 'H. UJU SARJU, S.PKP', jabatan: 'Ketua Yayasan', ttd: 'ttd.png' },
  // Ketua pengganti: { nama, jabatan, ttd, mulai:'YYYY-MM-DD' }. SK memakai ketua yang berlaku pada tanggal ditetapkan.
  ketua_daftar: [],
  // nama unit lengkap dipakai di baris "Unit Kerja" dan judul SK Kepala Sekolah
  unit: {
    'RAIT': { nama: 'RAIT INSAN CENDIKIA', lokasi: 'TENGGARONG SEBERANG' },
    'SDIT': { nama: 'SDIT INSAN CENDIKIA', lokasi: 'TENGGARONG SEBERANG' },
    'SMPIT': { nama: 'SMPIT INSAN CENDIKIA BOARDING SCHOOL', lokasi: 'TENGGARONG SEBERANG' },
    'SMA IT': { nama: 'SMA IT INSAN CENDIKIA', lokasi: 'TENGGARONG SEBERANG' },
    'Yayasan': { nama: 'YAYASAN AMAL SEJAHTERA INSAN CENDIKIA', lokasi: 'TENGGARONG SEBERANG' },
  },
  // Teks bawaan "Memperhatikan" bagian "Tentang ...". Boleh ditimpa per SK (sk.memperhatikan_tentang).
  memperhatikan_tentang: {
    GURU: 'Tentang Pengangkatan Kepala Sekolah, Realisasi Kebutuhan Guru, Pembagian Tugas Guru dan General Support (Tata Usaha, Wakar Malam, Clening Service, Satpam).',
    KEPSEK: "Tentang Pengangkatan Kepala Sekolah, Manajer Penjamin Mutu AlQur'an, Realisasi Kebutuhan Guru & Pembagian Tugas Guru.",
    MANAGER: 'Tentang Pengangkatan Manager Yayasan.',
  },
  tembusan: [
    'Kepala Dinas Pendidikan dan Kebudayaan Kabupaten Kutai Kartanegara',
    'Kepala UPT. Layanan Pendidikan Kec. Tenggarong Seberang',
    'Yang bersangkutan',
    'Pertinggal',
  ],
  mengingat: [
    'Undang-undang RI nomor 20 tahun 2003 tentang sistem Pendidikan Nasional',
    'Undang-undang RI nomor 14 tahun 2005 tentang guru dan dosen',
    'Peraturan pemerintah RI nomor 19 tahun 2005 tentang Standar Nasional Pendidikan',
    'Peraturan pemerintah RI nomor 74 tahun 2008 tentang guru',
    'Peraturan pemerintah RI nomor 17 tahun 2010 pengelolaan dan penyelenggaraan pendidikan',
    'Pedoman pelaksanaan tugas guru dan pengawas tahun 2018',
    'AD/ART Yayasan Amal Sejahtera Insan Cendikia',
  ],
};

const BULAN_ID = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// '2026-07-01' -> '01 Juli 2026'
// Teks tetap yang dipakai bersama oleh cetak PDF (HTML) dan Word.
export const TEKS = {
  menimbang: [
    'Bahwa proses belajar mengajar merupakan inti proses penyelenggaraan pendidikan pada satuan pendidikan.',
    'Bahwa dalam rangka pelaksanaan dan ketertiban pekerjaan disekolah, perlu mengangkat Kepala Sekolah, Guru dan Tenaga Support Lainnya.',
  ],
  keduaGuru: [
    'Dalam melaksanakan tugasnya sehari-hari dibawah koordinasi Manager Sumber Daya Manusia (SDM), Manager Operasional Sekolah, Kepala Sekolah, dan bertanggung jawab kepada Ketua Yayasan Amal Sejahtera Insan Cendikia.',
    'Untuk pembagian jumlah jam dan bidang study akan diterbitkan Surat Keputusan beban kerja dari Kepala Sekolah.',
  ],
  // Manager Yayasan. Belum ada contoh dari yayasan, jadi ikut pola SK Karyawan dan perlu dicek admin utama.
  menimbangManager: [
    'Bahwa proses belajar mengajar merupakan inti proses penyelenggaraan pendidikan pada satuan pendidikan.',
    'Bahwa dalam rangka pelaksanaan dan ketertiban pekerjaan di lingkungan yayasan, perlu mengangkat Manager Yayasan.',
  ],
  keduaManager: [
    'Dalam melaksanakan tugasnya sehari-hari dibawah koordinasi Pengurus Yayasan, dan bertanggung jawab kepada Ketua Yayasan Amal Sejahtera Insan Cendikia.',
    'Uraian tugas dan wewenang akan diatur lebih lanjut oleh Ketua Yayasan.',
  ],
  keduaKepsekA: 'Dalam melaksanakan tugasnya, perlu berkoordinasi dan bertanggung jawab kepada Pengurus Yayasan Amal Sejahtera Insan Cendikia',
  keduaKepsekC: 'Pelaksanaan Tugas amanah diberikan wewenang penuh dalam mengembangkan sekolah dan memajukan sekolah bersama dan atau sesuai hasil amanah Undang - undang yakni mencerdaskan Anak Bangsa.',
  ketiga: 'Segala biaya yang timbul akibat dikeluarkannya Surat Keputusan ini akan dibebankan kepada Rencana Anggaran Pendapatan Belanja Sekolah (RAPBS).',
  keempat: 'Apabila kemudian terdapat kekeliruan dalam penetapannya akan diperbaiki sebagaimana mestinya.',
  kelima: 'Surat Keputusan ini berlaku sejak tanggal ditetapkan',
  penutup: 'Keputusan ini diberikan kepada yang bersangkutan untuk dipergunakan sebagaimana mestinya.',
};

export function tglId(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  if (!m) return '';
  return `${m[3]} ${BULAN_ID[Number(m[2])]} ${m[1]}`;
}

// Ketua yang berlaku pada tanggal tertentu. Daftar pengganti dipilih dengan "mulai" terbaru yang belum lewat,
// kalau tidak ada dipakai ketua bawaan. Jadi SK lama tetap memakai ketua lamanya.
export function ketuaUntuk(settings, tglIso) {
  const dasar = { ttd: 'ttd.png', ...(settings.ketua || {}) };
  const t = String(tglIso || '');
  const cocok = (settings.ketua_daftar || [])
    .filter((k) => k && k.mulai && (!t || k.mulai <= t))
    .sort((a, b) => String(b.mulai).localeCompare(String(a.mulai)))[0];
  return cocok ? { jabatan: dasar.jabatan, ...cocok } : dasar;
}

export function unitLengkap(unit, settings) {
  const u = settings.unit[unit];
  return u ? `${u.nama} ${u.lokasi}` : String(unit || '');
}

const CSS = `
@page { size: 215.9mm 330mm; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #fff; }
body { font-family: "Times New Roman", "Liberation Serif", Tinos, serif; font-size: 11pt; color: #000; }
.page { position: relative; width: 215.9mm; height: 330mm; padding: 8mm 7.8mm 4mm 11.7mm; overflow: hidden; page-break-after: always; }
.wm { position: absolute; left: 50%; top: 50%; width: 125mm; transform: translate(-50%, -42%); opacity: .10; z-index: 0; }
.in { position: relative; z-index: 1; }
.kop { margin-left: 4mm; display: flex; align-items: center; gap: 4mm; padding-bottom: 1.5mm; border-bottom: 1.2mm solid #000; }
.kop img { width: 30mm; height: 30mm; flex: none; }
.kop .t { flex: 1; text-align: center; line-height: 1.18; }
.kop .t1 { font-size: 15pt; font-weight: bold; color: #538135; }
.kop .t2 { font-size: 14pt; font-weight: bold; }
.kop .t3 { font-size: 12pt; font-weight: bold; color: #0070C0; }
.kop .t5 { font-size: 10pt; margin-top: 1mm; }
.judul { text-align: center; font-weight: bold; margin-top: 4mm; line-height: 1.25; }
.judul .u { text-decoration: underline; }
.judul .gap { margin-top: 3.5mm; }
table.isi { width: 100%; border-collapse: collapse; margin-top: 3mm; }
table.isi td { vertical-align: top; padding: 0; line-height: 1.27; }
td.l { width: 38mm; }
td.k { width: 5mm; text-align: left; }
td.v { text-align: justify; }
td.v .b { font-weight: bold; }
tr.bio td.v { text-align: left; }
.row-gap td { padding-top: 1.4mm; }
ol, ul { margin: 0; padding: 0; list-style: none; }
.li { display: flex; }
.li .n { width: 6mm; flex: none; }
.li .t { flex: 1; text-align: justify; }
.tengah { text-align: center; font-weight: bold; margin: 1.5mm 0 0; }
.penutup { margin: 3mm 0 0 3mm; }
.ttd { position: relative; margin: 3mm 0 0 100mm; line-height: 1.4; }
.ttd .garis { text-decoration: underline; }
.ttd .jab { font-weight: bold; margin-top: 3mm; }
.ttd .stempel { position: absolute; left: -6mm; top: 18mm; width: 46mm; mix-blend-mode: multiply; }
.ttd .qr { position: absolute; left: 0; top: 18.5mm; display: flex; align-items: center; gap: 2.2mm; }
.ttd .qr img { width: 20mm; height: 20mm; display: block; }
.ttd .qr span { width: 38mm; font-size: 6.8pt; line-height: 1.25; font-style: italic; }
.ttd .nama { font-weight: bold; text-decoration: underline; margin-top: 20mm; }
.tembusan { margin-top: 2mm; margin-left: 10.5mm; font-style: italic; line-height: 1.3; }
.tembusan .h { text-decoration: underline; }
.tembusan div { display: flex; }
.tembusan span.n { width: 6mm; }
@media screen { body { background: #888; } .page { margin: 8mm auto; background: #fff; box-shadow: 0 0 6px #0005; } }
`;

function listHuruf(items) {
  return items.map((t, i) => `<div class="li"><span class="n">${'abcdefgh'[i]}.</span><span class="t">${esc(t)}</span></div>`).join('');
}
function listAngka(items) {
  return items.map((t, i) => `<div class="li"><span class="n">${i + 1}.</span><span class="t">${esc(t)}</span></div>`).join('');
}
const row = (l, v, cls = '') => `<tr class="${cls}"><td class="l">${l}</td><td class="k">:</td><td class="v">${v}</td></tr>`;

export function renderSK(sk, settings = DEFAULT_SETTINGS, opts = {}) {
  const S = settings;
  const kepsek = sk.jenis === 'KEPSEK';
  const manager = sk.jenis === 'MANAGER';
  const ketua = ketuaUntuk(S, sk.tgl_tetapkan);
  const unitFull = unitLengkap(sk.unit, S);
  const mulai = tglId(sk.mulai);
  const akhir = tglId(sk.akhir);
  const tetap = tglId(sk.tgl_tetapkan);
  const tentang = sk.memperhatikan_tentang || S.memperhatikan_tentang[sk.jenis];
  const ttl = `${sk.tempat_lahir || ''}, ${tglId(sk.tgl_lahir)}`.toUpperCase();
  const jabatan = sk.jabatan || (kepsek ? `KEPALA SEKOLAH ${unitFull}` : '');
  const judulBaris1 = kepsek
    ? `PENGANGKATAN KEPALA SEKOLAH ${S.unit[sk.unit] ? S.unit[sk.unit].nama : esc(sk.unit)}`
    : manager ? 'PENGANGKATAN MANAGER YAYASAN' : 'PENGANGKATAN GURU / KARYAWAN YAYASAN';
  const judulBaris2 = 'TENGGARONG SEBERANG - KUTAI KARTANEGARA';

  const bio = (h) => h.replace('<tr class="">', '<tr class="bio">');
  const biodata = kepsek
    ? [
        row('<b>Nama Lengkap</b>', `<span class="b">${esc(sk.nama)}</span>`),
        row('Tempat Tanggal Lahir', `<span class="b">${esc(ttl)}</span>`),
        row('Pendidikan Terakhir', `<span class="b">${esc(sk.pendidikan)}</span>`),
        row('NIPY', `<span class="b">${esc(sk.nipy)}</span>`),
        row('Jabatan', `<span class="b">${esc(jabatan)}</span>`),
      ]
    : [
        row('Nama Lengkap', `<span class="b">${esc(sk.nama)}</span>`),
        row('Tempat, Tanggal Lahir', `<span class="b">${esc(ttl)}</span>`),
        row('Pendidikan Terakhir', `<span class="b">${esc(sk.pendidikan)}</span>`),
        row('NIPY', `<span class="b">${esc(sk.nipy)}</span>`),
        row('Jabatan', `<span class="b">${esc(jabatan)}</span>`),
        row('Unit Kerja', `<span class="b">${esc(unitFull)}</span>`),
      ];

  const pertama = kepsek
    ? row('<b>Pertama</b>', 'Mengangkat Saudara berikut ini :', 'row-gap')
    : row('<b>PERTAMA</b>', `<span class="b">Terhitung mulai ${esc(mulai)} sampai dengan ${esc(akhir)} mengangkat sebagai ${manager ? 'Manager Yayasan' : 'Guru/Karyawan'}</span> sebagai berikut :`, 'row-gap');

  const kedua = kepsek
    ? row('<b>Kedua</b>', listHuruf([TEKS.keduaKepsekA]).replace('</div>', '</div>') +
        `<div class="li"><span class="n">b.</span><span class="t b">Masa bakti terhitung mulai tanggal ${esc(mulai)} dan berakhir sampai dengan ${esc(akhir)}</span></div>` +
        `<div class="li"><span class="n">c.</span><span class="t">${esc(TEKS.keduaKepsekC)}</span></div>`, 'row-gap')
    : row('<b>KEDUA</b>', listHuruf(manager ? TEKS.keduaManager : TEKS.keduaGuru), 'row-gap');

  const L = kepsek ? ['Ketiga', 'Keempat', 'Kelima'] : ['KETIGA', 'KEEMPAT'];
  const ketiga = row(`<b>${L[0]}</b>`, TEKS.ketiga, 'row-gap');
  const keempat = row(`<b>${L[1]}</b>`, TEKS.keempat, 'row-gap');
  const kelima = kepsek ? row(`<b>${L[2]}</b>`, TEKS.kelima, 'row-gap') : '';

  const memperhatikan = `Hasil Rapat Yayasan Amal Sejahtera Insan Cendikia pada Hari/Tanggal : ${esc(sk.rapat)} ${esc(tentang)}`;

  // ttd: 'auto' = tanda tangan + stempel digital, 'qr' = QR cek keaslian, 'blank' = kosong untuk tanda tangan basah
  const stempel = opts.ttd === 'blank' ? ''
    : opts.ttd === 'qr'
      ? (opts.qrSrc ? `<div class="qr"><img src="${esc(opts.qrSrc)}" alt="QR Code cek keaslian SK"><span>Dokumen ini ditandatangani secara elektronik. Pindai QR Code untuk memeriksa keaslian.</span></div>` : '')
      : `<img class="stempel" src="${esc(opts.ttdSrc || `${opts.ttdBase || 'assets/'}${ketua.ttd}`)}" alt="">`;

  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${esc(sk.nomor)} ${esc(sk.nama)}</title><style>${CSS}</style></head><body>
<div class="page">
  <img class="wm" src="${esc(opts.logoSrc || 'assets/logo.png')}" alt="">
  <div class="in">
    <div class="kop">
      <img src="${esc(opts.logoSrc || 'assets/logo.png')}" alt="">
      <div class="t">
        <div class="t1">${esc(S.yayasan.nama)}</div>
        <div class="t2">${esc(S.yayasan.lokasi)}</div>
        <div class="t3">${esc(S.yayasan.sk_kemenkumham)}</div>
        <div class="t3">${esc(S.yayasan.akte)}</div>
        <div class="t5">${esc(S.yayasan.alamat)}</div>
      </div>
    </div>
    <div class="judul">
      <div>SURAT KEPUTUSAN</div>
      <div class="u">KETUA ${esc(S.yayasan.nama)}</div>
      <div>Nomor : ${esc(sk.nomor)}</div>
      <div class="gap">TENTANG</div>
      <div>${judulBaris1}</div>
      <div>${judulBaris2}</div>
    </div>
    <table class="isi">
      ${row('Menimbang', listHuruf(manager ? TEKS.menimbangManager : TEKS.menimbang), 'row-gap')}
      ${row('Mengingat', listAngka(S.mengingat))}
      ${row('Memperhatikan', memperhatikan)}
      <tr><td colspan="3"><div class="tengah">MEMUTUSKAN</div></td></tr>
      ${row('Menetapkan', '')}
      ${pertama}
      ${biodata.map(bio).join('\n')}
      ${kedua}
      ${ketiga}
      ${keempat}
      ${kelima}
    </table>
    ${kepsek ? '' : `<div class="penutup">${TEKS.penutup}</div>`}
    <div class="ttd">
      ${stempel}
      <div>Ditetapkan di &nbsp;&nbsp;: ${esc(S.yayasan.tempat_tetap)}</div>
      <div class="garis">Pada Tanggal &nbsp;: ${esc(tetap)}</div>
      <div class="jab">${esc(ketua.jabatan)}</div>
      <div class="nama">${esc(ketua.nama)}</div>
    </div>
    <div class="tembusan">
      <div class="h">Tembusan disampaikan kepada Yth :</div>
      ${S.tembusan.map((t, i) => `<div><span class="n">${i + 1}.</span><span>${esc(t)}</span></div>`).join('')}
    </div>
  </div>
</div>
</body></html>`;
}
