// A picture becomes a PDF with one page, and a downloaded file finds its book. Run with: npm test
import test from 'node:test'; import assert from 'node:assert/strict'; import crypto from 'node:crypto'; import { readFileSync } from 'node:fs';
const { onePage } = await import('../src/lib/onepage.ts'), { booksOfFile } = await import('../src/lib/bookfile.ts'), text = b => Buffer.from(b).toString('latin1');
/** The skeleton of a JPEG: a header, a table, the frame with its size, and then anything. */
const jpeg = ({ wide = 4961, high = 3508, colours = 3, frame = 0xc0, before = [] } = {}) => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xc4, 0, 5, 9, 9, 9, ...before, 0xff, frame, 0, 17, 8, high >> 8, high & 255, wide >> 8, wide & 255, colours, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, ...crypto.randomBytes(500), 0xff, 0xd9]);
test('a chart becomes a PDF with one page', () => {
  for (const [picture, box, space] of [[jpeg(), '842 595', 'DeviceRGB'], [jpeg({ wide: 3508, high: 4961, frame: 0xc2 }), '595 841', 'DeviceRGB'], [jpeg({ colours: 1, before: [0xff, 0xff] }), '842 595', 'DeviceGray']]) {
    const pdf = onePage(picture), s = text(pdf), table = +/startxref\n(\d+)\n%%EOF\n$/.exec(s)[1]; assert.ok(s.startsWith('%PDF-1.4\n')); assert.ok(s.slice(table).startsWith('xref\n0 6\n'));
    const at = [...s.slice(table).matchAll(/^(\d{10}) 00000 n $/gm)].map(m => +m[1]); assert.equal(at.length, 5); at.forEach((n, i) => assert.ok(s.slice(n).startsWith(`${i + 1} 0 obj\n`), 'object ' + (i + 1)));
    assert.ok(s.includes(`/MediaBox [0 0 ${box}]`), box); assert.ok(s.includes('/ColorSpace /' + space)); const from = s.lastIndexOf('stream\n', s.lastIndexOf('\nendstream')) + 7; assert.equal(Buffer.compare(Buffer.from(pdf.subarray(from, from + picture.length)), Buffer.from(picture)), 0, 'the picture itself is not changed');
  }
});
test('anything else is left alone', () => { for (const x of [new Uint8Array(), new Uint8Array([0xff, 0xd8]), new TextEncoder().encode('%PDF-1.7 and more'), jpeg({ colours: 4 }), jpeg({ wide: 0 }), jpeg().subarray(0, 18)]) assert.equal(onePage(x), null); });

const books = JSON.parse(readFileSync(new URL('../src/data/books.json', import.meta.url), 'utf8')), nine = books.filter(b => b.family === 'sindh' && b.grades.includes(9)), names = (f, list = nine) => booksOfFile(f, list).map(b => b.file + ', ' + b.medium).sort();
test('a downloaded file finds its book', () => {
  const one = books.filter(b => b.id === 'sindh-139'); for (const f of ['English Book I.pdf', 'English Book I (1).pdf', 'English Book I-1.pdf', 'English_Book_I.pdf', 'english book i.PDF']) assert.equal(booksOfFile(f, one).length, 1, f);
  assert.deepEqual(names('Biology IX.pdf'), ['Biology IX, English', 'Biology IX, Sindhi', 'Biology IX, Urdu']); assert.deepEqual(names('Biology IX (2).pdf'), names('Biology IX.pdf')); assert.deepEqual(names('Biology X.pdf'), [], 'a book of another class'); assert.deepEqual(names('my notes.pdf'), []);
  for (const b of books.filter(b => b.family === 'sindh')) assert.ok(booksOfFile(b.file + '.pdf', books.filter(x => x.family === 'sindh' && x.grades.includes(b.grades[0]))).includes(b), b.file);
});
