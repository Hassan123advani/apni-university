import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pageAnswer } from "../src/lib/pageAnswer.ts";
const read = path => readFileSync(new URL("../" + path, import.meta.url));
const data = key => JSON.parse(read("src/data/" + key + ".json"));
test("GU Tech semester coverage and independent extra skills", () => {
  const subjects = data("catalog"), plan = data("gu");
  assert.deepEqual(plan.semesterCredits.map((_,i) => subjects.filter(s => s.semester === i+1).length), [8,9,8,8,8,9,6,4]);
  assert.deepEqual(subjects.filter(s => s.semester <= 8).map(s => s.id).sort(), [...plan.order].sort());
  assert.equal(new Set(plan.order).size, 60);
  assert.equal(subjects.filter(s => s.code === "MD102").length, 2);
  assert.equal(subjects.filter(s => s.semester === 9).length, 6);
});
test("All university topics have a lesson, notes and practice", () => {
  const clips = data("clips"), voiced = data("lessons");
  const topics = data("courses").subjects.flatMap(s => s.topics);
  assert.equal(topics.length, 135);
  for (const t of topics) {
    assert.ok(t.notes && t.questions.length && t.mcqs, t._id);
    if (voiced[t._id]) continue;
    assert.equal(clips[t._id].title, t.title);
    const film = read("public/explain/" + t._id + ".webm");
    assert.equal(film.readUInt32BE(0), 0x1a45dfa3);
    assert.ok(film.includes("V_VP8"));
    assert.ok(read("public/explain/" + t._id + ".webp").length > 1000);
  }
});
test("Library index contains only the distributed editions and correct sizes", () => {
  const sizes = JSON.parse(read("public/library/index.json")), titles = data("library");
  assert.deepEqual(Object.keys(sizes).sort(), titles.map(b => b.id).sort());
  for (const title of titles) {
    const file = read("public/library/" + title.id + ".pdf");
    assert.equal(file.subarray(0,5).toString(), "%PDF-");
    assert.equal(file.length, sizes[title.id]);
    assert.ok(file.subarray(-2048).includes("%%EOF"));
  }
});
test("Page search works when an on-device model is unavailable", async () => {
  assert.match(await pageAnswer("Why use a queue?", "Context. A queue is first in, first out. More."), /Matching passage/);
  assert.match(await pageAnswer("What is it?", ""), /could not read/);
});
