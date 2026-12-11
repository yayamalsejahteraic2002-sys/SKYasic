// Buat dokumen Word (.docx) SK. Pustaka `docx` dikirim dari luar (D) supaya kode sama
// jalan di peramban (CDN) dan di Node (tes).
import { TEKS, tglId, unitLengkap, ketuaUntuk } from './templates.js';

const MM = 56.6929;            // 1 mm dalam twip
const PX = (mm) => Math.round(mm * 96 / 25.4);
const FONT = 'Times New Roman';

// Lebar dan tinggi PNG dari kepala berkas (supaya gambar ttd ketua baru tidak gepeng).
export function ukuranPng(b) {
  const u = new Uint8Array(b);
  const w = ((u[16] << 24) | (u[17] << 16) | (u[18] << 8) | u[19]) >>> 0;
  const h = ((u[20] << 24) | (u[21] << 16) | (u[22] << 8) | u[23]) >>> 0;
  return w && h ? { w, h } : { w: 461, h: 279 };
}

export function buatDocx(D, sk, S, aset, { ttd = 'auto' } = {}) {
  const { Document, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType, ImageRun, VerticalAlign,
    HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, HorizontalPositionAlign, VerticalPositionAlign, TabStopType, TableLayoutType } = D;
  const kepsek = sk.jenis === 'KEPSEK';
  const manager = sk.jenis === 'MANAGER';
  const ketua = ketuaUntuk(S, sk.tgl_tetapkan);
  const unitFull = unitLengkap(sk.unit, S);
  const mulai = tglId(sk.mulai), akhir = tglId(sk.akhir), tetap = tglId(sk.tgl_tetapkan);
  const tentang = sk.memperhatikan_tentang || S.memperhatikan_tentang[sk.jenis];
  const ttl = `${sk.tempat_lahir || ''}, ${tglId(sk.tgl_lahir)}`.toUpperCase();
  const jabatan = sk.jabatan || (kepsek ? `KEPALA SEKOLAH ${unitFull}` : '');

  const run = (text, o = {}) => new TextRun({ text, font: FONT, size: o.size || 22, bold: o.bold, italics: o.italics, underline: o.underline ? {} : undefined, color: o.color });
  const para = (children, o = {}) => new Paragraph({
    children: Array.isArray(children) ? children : [children],
    alignment: o.align || AlignmentType.LEFT,
    spacing: { after: o.after ?? 0, before: o.before ?? 0, line: o.line || 250 },
    indent: o.indent,
    tabStops: o.tabs,
    keepNext: o.keepNext,
  });
  const sel = (children, w, o = {}) => new TableCell({
    children, width: { size: w, type: WidthType.DXA }, verticalAlign: VerticalAlign.TOP,
    borders: o.borders || nol, margins: { top: o.top || 0, bottom: 0, left: 0, right: 0 }, columnSpan: o.span,
  });
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const nol = { top: none, bottom: none, left: none, right: none };

  // ---- kop ----
  const logoPx = PX(30);
  const kop = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE }, layout: TableLayoutType.FIXED,
    columnWidths: [Math.round(33 * MM), 9526 - Math.round(33 * MM)],
    borders: { top: none, left: none, right: none, insideHorizontal: none, insideVertical: none, bottom: none },
    rows: [new TableRow({ children: [
      sel([new Paragraph({ children: [new ImageRun({ data: aset.logo, transformation: { width: logoPx, height: logoPx }, type: 'png' })], spacing: { after: 0 } })], Math.round(33 * MM), { borders: { ...nol, bottom: none } }),
      sel([
        para(run(S.yayasan.nama, { size: 30, bold: true, color: '538135' }), { align: AlignmentType.CENTER, line: 250 }),
        para(run(S.yayasan.lokasi, { size: 28, bold: true }), { align: AlignmentType.CENTER, line: 250 }),
        para(run(S.yayasan.sk_kemenkumham, { size: 24, bold: true, color: '0070C0' }), { align: AlignmentType.CENTER, line: 250 }),
        para(run(S.yayasan.akte, { size: 24, bold: true, color: '0070C0' }), { align: AlignmentType.CENTER, line: 250 }),
        para(run(S.yayasan.alamat, { size: 18 }), { align: AlignmentType.CENTER, line: 250, before: 30 }),
      ], 9526 - Math.round(33 * MM), { borders: { ...nol, bottom: none } }),
    ] })],
  });

  const garisKop = new Paragraph({ children: [], spacing: { after: 0, line: 20 }, border: { bottom: { style: BorderStyle.SINGLE, size: 24, space: 1, color: '000000' } } });

  // ---- tanda air logo, di belakang teks ----
  const tandaAir = new Paragraph({ children: [new ImageRun({
    data: aset.logoWm, type: 'png', transformation: { width: PX(125), height: PX(125) },
    floating: {
      horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, align: HorizontalPositionAlign.CENTER },
      verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, align: VerticalPositionAlign.CENTER },
      behindDocument: true, wrap: { type: D.TextWrappingType.NONE },
    },
  })], spacing: { after: 0, line: 20 } });

  // ---- judul ----
  const C = AlignmentType.CENTER;
  const judul1 = kepsek ? `PENGANGKATAN KEPALA SEKOLAH ${S.unit[sk.unit] ? S.unit[sk.unit].nama : sk.unit}` : manager ? 'PENGANGKATAN MANAGER YAYASAN' : 'PENGANGKATAN GURU / KARYAWAN YAYASAN';
  const judul = [
    para(run('SURAT KEPUTUSAN', { bold: true }), { align: C, before: 120 }),
    para(run(`KETUA ${S.yayasan.nama}`, { bold: true, underline: true }), { align: C }),
    para(run(`Nomor : ${sk.nomor || ''}`, { bold: true }), { align: C }),
    para(run('TENTANG', { bold: true }), { align: C, before: 100 }),
    para(run(judul1, { bold: true }), { align: C }),
    para(run('TENGGARONG SEBERANG - KUTAI KARTANEGARA', { bold: true }), { align: C, after: 80 }),
  ];

  // ---- isi: tabel 3 kolom ----
  const W = [Math.round(38 * MM), Math.round(5 * MM)];
  W.push(9526 - W[0] - W[1]);
  const J = AlignmentType.JUSTIFIED;
  const huruf = (items, kode = 'abcdefgh') => items.map((t, i) => new Paragraph({
    children: [run(`${kode[i]}.\t`), ...(Array.isArray(t) ? t : [run(t)])],
    alignment: J, spacing: { after: 0, line: 250 },
    indent: { left: Math.round(6 * MM), hanging: Math.round(6 * MM) }, tabStops: [{ type: TabStopType.LEFT, position: Math.round(6 * MM) }],
  }));
  const baris = (label, isi, o = {}) => new TableRow({ cantSplit: true, children: [
    sel([para(typeof label === 'string' ? run(label, { bold: o.tebal }) : label)], W[0], { top: o.gap ? 50 : 0 }),
    sel([para(run(':'))], W[1], { top: o.gap ? 50 : 0 }),
    sel(isi, W[2], { top: o.gap ? 50 : 0 }),
  ] });
  const teks = (t, o = {}) => para(run(t, o), { align: o.align || J });

  const bioBaris = (kiri, kanan) => new TableRow({ children: [
    sel([para(run(kiri))], Math.round(40 * MM)), sel([para(run(':'))], Math.round(5 * MM)),
    sel([para(run(kanan, { bold: true }))], W[2] - Math.round(45 * MM)),
  ] });
  const bioData = kepsek
    ? [['Nama Lengkap', sk.nama], ['Tempat Tanggal Lahir', ttl], ['Pendidikan Terakhir', sk.pendidikan], ['NIPY', sk.nipy], ['Jabatan', jabatan]]
    : [['Nama Lengkap', sk.nama], ['Tempat, Tanggal Lahir', ttl], ['Pendidikan Terakhir', sk.pendidikan], ['NIPY', sk.nipy], ['Jabatan', jabatan], ['Unit Kerja', unitFull]];
  const bio = new Table({
    width: { size: W[2], type: WidthType.DXA }, layout: TableLayoutType.FIXED,
    columnWidths: [Math.round(40 * MM), Math.round(5 * MM), W[2] - Math.round(45 * MM)],
    borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
    rows: bioData.map(([a, b]) => bioBaris(a, String(b ?? ''))),
  });

  const pertamaIsi = kepsek
    ? [teks('Mengangkat Saudara berikut ini :')]
    : [para([run(`Terhitung mulai ${mulai} sampai dengan ${akhir} mengangkat sebagai ${manager ? 'Manager Yayasan' : 'Guru/Karyawan'}`, { bold: true }), run(' sebagai berikut :')], { align: J })];
  const keduaIsi = kepsek
    ? huruf([TEKS.keduaKepsekA, [run(`Masa bakti terhitung mulai tanggal ${mulai} dan berakhir sampai dengan ${akhir}`, { bold: true })], TEKS.keduaKepsekC])
    : huruf(manager ? TEKS.keduaManager : TEKS.keduaGuru);
  const ang = ['Ketiga', 'Keempat', 'Kelima'];
  const namaAng = (i) => (kepsek ? ang[i] : ang[i].toUpperCase());

  const rows = [
    baris('Menimbang', huruf(manager ? TEKS.menimbangManager : TEKS.menimbang), { gap: true }),
    baris('Mengingat', S.mengingat.map((t, i) => new Paragraph({
      children: [run(`${i + 1}.\t${t}`)], alignment: J, spacing: { after: 0, line: 250 },
      indent: { left: Math.round(6 * MM), hanging: Math.round(6 * MM) }, tabStops: [{ type: TabStopType.LEFT, position: Math.round(6 * MM) }],
    }))),
    baris('Memperhatikan', [teks(`Hasil Rapat Yayasan Amal Sejahtera Insan Cendikia pada Hari/Tanggal : ${sk.rapat || ''} ${tentang}`)]),
    new TableRow({ children: [sel([para(run('MEMUTUSKAN', { bold: true }), { align: C, before: 40 })], 9526, { span: 3 })] }),
    baris('Menetapkan', [para(run(''))]),
    baris(kepsek ? 'Pertama' : 'PERTAMA', pertamaIsi, { tebal: true, gap: true }),
    new TableRow({ children: [sel([para(run(''))], W[0]), sel([para(run(''))], W[1]), sel([bio], W[2])] }),
    baris(kepsek ? 'Kedua' : 'KEDUA', keduaIsi, { tebal: true, gap: true }),
    baris(namaAng(0), [teks(TEKS.ketiga)], { tebal: true, gap: true }),
    baris(namaAng(1), [teks(TEKS.keempat)], { tebal: true, gap: true }),
    ...(kepsek ? [baris(namaAng(2), [teks(TEKS.kelima)], { tebal: true, gap: true })] : []),
  ];
  const isi = new Table({
    width: { size: 9526, type: WidthType.DXA }, layout: TableLayoutType.FIXED, columnWidths: W,
    borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
    rows,
  });

  // ---- tanda tangan dan tembusan ----
  const kiri = Math.round(100 * MM);
  const lebarCap = 46; // mm, sama dengan PDF
  const melayang = (data, lebarMm, tinggiPx, kiriMm, atasMm) => new ImageRun({
    data, type: 'png', transformation: { width: PX(lebarMm), height: tinggiPx },
    floating: {
      horizontalPosition: { relative: HorizontalPositionRelativeFrom.MARGIN, offset: Math.round(kiriMm * 36000) },
      verticalPosition: { relative: VerticalPositionRelativeFrom.PARAGRAPH, offset: Math.round(atasMm * 36000) },
      behindDocument: false, wrap: { type: D.TextWrappingType.NONE },
    },
  });
  // Mode: 'auto' = tanda tangan + stempel digital, 'qr' = QR cek keaslian, 'blank' = kosong.
  // aset.qr = gambar QR beserta keterangan di kanannya (62 x 20 mm), dibuat di peramban.
  let cap = [];
  if (ttd === 'qr' && aset.qr) cap = [melayang(aset.qr, 62, PX(20), 100, 18.5)];
  else if (ttd !== 'blank' && ttd !== 'qr') {
    const z = ukuranPng(aset.ttd);
    cap = [melayang(aset.ttd, lebarCap, Math.round(PX(lebarCap) * z.h / z.w), 100 - 6, 18)];
  }
  const penutup = kepsek ? [] : [para(run(TEKS.penutup), { before: 100, indent: { left: Math.round(3 * MM) } })];
  const tanda = [
    ...penutup,
    para([...cap, run(`Ditetapkan di   : ${S.yayasan.tempat_tetap}`)], { indent: { left: kiri }, before: 120, keepNext: true }),
    para(run(`Pada Tanggal  : ${tetap}`, { underline: true }), { indent: { left: kiri }, keepNext: true }),
    para(run(ketua.jabatan, { bold: true }), { indent: { left: kiri }, before: 60, keepNext: true }),
    para(run(ketua.nama, { bold: true, underline: true }), { indent: { left: kiri }, before: 1250 }),
  ];
  const tembusan = [
    para(run('Tembusan disampaikan kepada Yth :', { italics: true, underline: true, size: 20 }), { before: 80, indent: { left: Math.round(10.5 * MM) } }),
    ...S.tembusan.map((t, i) => new Paragraph({
      children: [run(`${i + 1}.\t${t}`, { italics: true, size: 20 })], spacing: { after: 0, line: 252 },
      indent: { left: Math.round(10.5 * MM) + Math.round(6 * MM), hanging: Math.round(6 * MM) }, tabStops: [{ type: TabStopType.LEFT, position: Math.round(16.5 * MM) }],
    })),
  ];

  return new Document({
    creator: 'SK Yasic', title: `${sk.nomor || 'SK'} - ${sk.nama}`,
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{
      properties: { page: { size: { width: 12242, height: 18711 }, margin: { top: 454, bottom: 284, left: 1276, right: 1440, header: 0, footer: 0 } } },
      children: [tandaAir, kop, garisKop, ...judul, isi, ...tanda, ...tembusan],
    }],
  });
}
