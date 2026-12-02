// Mengubah foto atau hasil scan ijazah (JPG/PNG) menjadi PDF satu halaman A4, langsung di browser.
// Gambar dikompres ulang ke JPEG lalu disisipkan apa adanya (DCTDecode), jadi tidak perlu library tambahan.

const A4 = { w: 595.28, h: 841.89 }; // ukuran dalam point
const MAX_PX = 2000;

const enc = new TextEncoder();

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gambar tidak bisa dibaca.'));
    };
    img.src = url;
  });
}

async function toJpeg(file: File) {
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_PX / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#ffffff'; // PNG transparan diberi latar putih
  g.fillRect(0, 0, w, h);
  g.drawImage(img, 0, 0, w, h);
  const blob: Blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal mengubah gambar.'))), 'image/jpeg', 0.9)
  );
  return { bytes: new Uint8Array(await blob.arrayBuffer()), w, h };
}

export async function imageToPdf(file: File): Promise<Blob> {
  const { bytes, w, h } = await toJpeg(file);

  // Gambar diletakkan di tengah halaman A4 dengan margin 24 pt dan rasio tetap.
  const m = 24;
  const fit = Math.min((A4.w - 2 * m) / w, (A4.h - 2 * m) / h);
  const dw = +(w * fit).toFixed(2);
  const dh = +(h * fit).toFixed(2);
  const x = +((A4.w - dw) / 2).toFixed(2);
  const y = +((A4.h - dh) / 2).toFixed(2);
  const content = `q ${dw} 0 0 ${dh} ${x} ${y} cm /Im0 Do Q`;

  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let len = 0;
  const push = (p: Uint8Array | string) => {
    const b = typeof p === 'string' ? enc.encode(p) : p;
    parts.push(b);
    len += b.length;
  };
  const obj = (n: number, body: string) => {
    offsets[n] = len;
    push(`${n} 0 obj\n${body}\nendobj\n`);
  };

  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  offsets[4] = len;
  push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);
  push(bytes);
  push('\nendstream\nendobj\n');
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);

  const xref = len;
  let table = 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) table += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  push(`${table}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}
