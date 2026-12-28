/**
 * Makes a PDF with one page out of a JPEG picture, so that a chart opens in the same reader as a book: with zoom, with marking a part, and
 * with the AI beside it. The picture goes in as it is. Gives back null when the bytes are not an ordinary JPEG.
 */
export function onePage(jpeg: Uint8Array): Uint8Array<ArrayBuffer> | null {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return null; let wide = 0, high = 0, colours = 0;
  for (let i = 2; i + 9 < jpeg.length && jpeg[i] === 0xff;) {
    const kind = jpeg[i + 1]; if (kind === 0xff) { i++; continue; }
    if (kind >= 0xc0 && kind <= 0xcf && kind !== 0xc4 && kind !== 0xc8 && kind !== 0xcc) { high = jpeg[i + 5] << 8 | jpeg[i + 6]; wide = jpeg[i + 7] << 8 | jpeg[i + 8]; colours = jpeg[i + 9]; break; }
    i += 2 + (jpeg[i + 2] << 8 | jpeg[i + 3]);
  }
  if (!wide || !high || (colours !== 1 && colours !== 3)) return null;
  const w = wide >= high ? 842 : 595, h = Math.round(w * high / wide), draw = `q ${w} 0 0 ${h} 0 0 cm /P Do Q`, parts: Uint8Array[] = [], at: number[] = []; let size = 0; // as wide as an A4 page
  const add = (x: string | Uint8Array) => { const b = typeof x === "string" ? new TextEncoder().encode(x) : x; parts.push(b); size += b.length; }, object = (body: string, stream?: Uint8Array) => { at.push(size); add(`${at.length} 0 obj\n${body}\n`); if (stream) { add("stream\n"); add(stream); add("\nendstream\n"); } add("endobj\n"); };
  add("%PDF-1.4\n"); object("<< /Type /Catalog /Pages 2 0 R >>"); object("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"); object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Contents 4 0 R /Resources << /XObject << /P 5 0 R >> >> >>`);
  object(`<< /Length ${draw.length} >>`, new TextEncoder().encode(draw)); object(`<< /Type /XObject /Subtype /Image /Width ${wide} /Height ${high} /ColorSpace /${colours === 1 ? "DeviceGray" : "DeviceRGB"} /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  const table = size; add(`xref\n0 6\n0000000000 65535 f \n${at.map(n => String(n).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  const all = new Uint8Array(size); let to = 0; for (const p of parts) { all.set(p, to); to += p.length; } return all;
}
