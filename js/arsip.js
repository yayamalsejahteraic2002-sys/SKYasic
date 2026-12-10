// Buat PDF SK di peramban (gambar halaman F4 persis seperti pratinjau) untuk diarsipkan ke Drive.
const SRC = {
  html2canvas: 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
  jspdf: 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
};
const muat = {};
function skrip(nama, ada) {
  const sudah = ada();
  if (sudah) return Promise.resolve(sudah);
  muat[nama] ||= new Promise((ok, gagal) => {
    const el = document.createElement('script');
    el.src = SRC[nama];
    el.onload = () => ok(ada());
    el.onerror = () => { muat[nama] = null; gagal(new Error('Pustaka PDF gagal dimuat. Cek internet lalu coba lagi.')); };
    document.head.appendChild(el);
  });
  return muat[nama];
}

export const LEBAR_PX = 816, TINGGI_PX = 1247; // F4: 215.9 x 330 mm pada 96 dpi

// htmlPenuh: hasil renderSK(...). Kembalikan PDF dalam base64 (tanpa awalan data:).
export async function buatPdfBase64(htmlPenuh) {
  const [h2c, jspdf] = await Promise.all([
    skrip('html2canvas', () => window.html2canvas),
    skrip('jspdf', () => window.jspdf),
  ]);
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = `position:fixed;left:-10000px;top:0;width:${LEBAR_PX}px;height:${TINGGI_PX}px;border:0`;
  document.body.appendChild(f);
  try {
    await new Promise((ok) => {
      f.addEventListener('load', ok, { once: true });
      f.srcdoc = htmlPenuh.replace('</head>', '<style>@media screen{body{background:#fff}.page{margin:0;box-shadow:none}}</style></head>');
    });
    const d = f.contentDocument;
    await Promise.all([...d.images].map((im) => (im.complete ? 1 : new Promise((ok) => { im.onload = im.onerror = ok; }))));
    if (d.fonts && d.fonts.ready) await d.fonts.ready;
    const kanvas = await h2c(d.querySelector('.page'), { scale: 2, backgroundColor: '#ffffff', width: LEBAR_PX, height: TINGGI_PX, windowWidth: LEBAR_PX, windowHeight: TINGGI_PX, useCORS: true, logging: false });
    const pdf = new jspdf.jsPDF({ unit: 'mm', format: [215.9, 330], orientation: 'portrait', compress: true });
    pdf.addImage(kanvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 215.9, 330, undefined, 'FAST');
    const uri = pdf.output('datauristring');
    return uri.slice(uri.indexOf('base64,') + 7);
  } finally { f.remove(); }
}
