// The loading of textbooks from Google Drive: right bytes, few questions, and no harm from a lost connection. Run with: npm test
import test from 'node:test'; import assert from 'node:assert/strict'; import crypto from 'node:crypto';
const { Blocks, BLOCK } = await import('../src/lib/blocks.ts'), B = BLOCK, wait = ms => new Promise(r => setTimeout(r, ms));
/** A book of `n` and a half blocks that lies far away. `asked` keeps every question. */
function book(n, most) {
  const data = new Uint8Array(crypto.randomBytes(n * B + B / 2 + 7)), asked = [], far = { down: false }, read = async (a, b) => { asked.push([a / B, Math.ceil(b / B)]); await wait(5); if (far.down) throw new Error('no internet'); return data.slice(a, b); }, k = new Blocks(data.length, read, most);
  const same = async (a, b) => { const to = Math.min(data.length, b * B), got = await k.get(a * B, to); assert.equal(Buffer.compare(got, data.subarray(a * B, to)), 0, `blocks ${a} to ${b}`); }; return { data, asked, far, k, same, read };
}
test('every block comes back with the right bytes, in any order, also the short last one', async () => { const b = book(20); b.k.begin(b.read(0, 2 * B)); for (const [x, y] of [[0, 1], [20, 21], [19, 20], [1, 2], [7, 8], [8, 11], [15, 16], [2, 7], [11, 15], [16, 19]]) await b.same(x, y); });
test('a very small book', async () => { for (const n of [0, 1, 2]) { const b = book(n); b.k.begin(b.read(0, Math.min(b.data.length, 2 * B))); for (let i = 0; i <= n; i++) await b.same(i, i + 1); } });
test('opening a book is two questions, and somebody who reads on hardly ever waits', async () => {
  const b = book(60); b.k.begin(b.read(0, 2 * B)); await Promise.all([b.same(0, 1), b.same(60, 61), b.same(59, 60)]); assert.deepEqual(b.asked, [[0, 2], [59, 61]]);
  for (let i = 1; i < 25; i++) { await b.same(i, i + 1); await wait(6); } assert.ok(b.asked.length <= 14, String(b.asked.length)); const at = new Map(); for (const [x, y] of b.asked) for (let i = x; i < y; i++) at.set(i, (at.get(i) || 0) + 1); assert.ok([...at.values()].every(n => n === 1), 'nothing comes twice');
});
test('on a thin connection only one block is fetched ahead', async () => { const b = book(40, 1); for (let i = 5; i < 12; i++) { await b.same(i, i + 1); await wait(6); } assert.ok(Math.max(...b.asked.map(x => x[1])) <= 13); });
test('after a lost connection the same block can be asked for again', async () => { const b = book(30); b.far.down = true; await assert.rejects(b.k.get(4 * B, 5 * B)); await wait(10); b.far.down = false; await b.same(4, 5); await b.same(5, 6); });
