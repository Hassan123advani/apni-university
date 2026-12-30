import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = name => JSON.parse(readFileSync(new URL("../src/data/" + name + ".json", import.meta.url)));
const courses = read("programme-courses"), books = read("library");
const plans = { bba: [6,6,6,6,6,6,6,5], dsai: [3,4,4,2], ibf: [4,3,3,1] };

test("GU Tech plans preserve course rows, duplicate codes and unlisted credits", () => {
  for (const [id, counts] of Object.entries(plans)) {
    const rows = courses.filter(c => c.program === id);
    assert.deepEqual(counts.map((_, i) => rows.filter(c => c.semester === i+1).length), counts);
    assert.equal(rows.length, counts.reduce((a,b) => a+b));
    assert.deepEqual(books.find(b => b.id === "guide-" + id).subjects, rows.map(c => c.id));
    for (const c of rows) assert.ok(c.focus && c.example && c.question && c.answer, c.id);
  }
  assert.equal(courses.filter(c => c.code === "RS 601").length, 2);
  assert.deepEqual(courses.filter(c => !c.credits).map(c => c.id), ["dsai-topics", "dsai-thesis-i"]);
  assert.equal(courses.filter(c => c.program === "bba").reduce((n,c) => n + Number(c.credits), 0), 135);
  assert.equal(courses.filter(c => c.program === "ibf").reduce((n,c) => n + Number(c.credits), 0), 36);
});

test("Every degree course has exactly one workbook page and all book references resolve", () => {
  const cs = read("catalog"), ids = [...cs,...courses].map(c => c.id);
  assert.equal(new Set(ids).size, ids.length);
  const guides = books.filter(b => b.id.startsWith("guide-"));
  assert.equal(guides.length, 4);
  assert.deepEqual(guides.find(b => b.id === "guide-bscs").subjects, read("gu").order);
  assert.deepEqual(guides.flatMap(g => g.subjects).sort(), [...cs.filter(c => c.semester <= 8), ...courses].map(c => c.id).sort());
  for (const g of guides) assert.equal(g.pages, g.subjects.length + 1);
  for (const book of books) for (const id of book.subjects) assert.ok(ids.includes(id), id);
});
