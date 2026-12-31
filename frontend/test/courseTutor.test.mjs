import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { courseAnswer, lessons } from "../src/lib/courseTutor.ts";

const data = key => JSON.parse(readFileSync(new URL("../src/data/" + key + ".json", import.meta.url)));
const corpus = lessons(data("courses"), data("school"));
const ask = (question, extra = {}) => courseAnswer({ question, lang: "en", history: [], track: "uni", signal: new AbortController().signal, ...extra }, corpus);
test("school and university answers point to the right lesson", async () => {
  for (const [question, phrase, unit] of [
    ["Explain normalization up to 3NF with an example", "department", "db.normalization"],
    ["Which conditions cause a deadlock?", "Mutual exclusion", "os.deadlocks"],
    ["What is the difference between a process and a thread?", "memory", "os.processes-and-threads"],
    ["Explain recursion step by step", "base case", "pf.functions-and-recursion"],
    ["Why do atoms make bonds?", "electrons", "c1.bonding"],
    ["Explain Newton’s third law with an example from daily life", "ground", "p1.newton"],
    ["Photosynthesis ko asaan lafzon mein samjhao", "pani", "b1.energy"]
  ]) {
    const reply = await ask(question);
    assert.equal(reply.unit, unit);
    assert.match(reply.content, new RegExp(phrase, "i"));
    assert.ok(reply.related[0].id);
  }
  const custom = await ask("How is a leaf adapted for photosynthesis?");
  assert.match(custom.content, /thin/);
  assert.equal((await ask("xylophonistic fairy tale")).related, undefined);
});
test("question, reveal and next stay in one chapter", async () => {
  const history = [];
  for (const q of ["What is photosynthesis?", "Quiz me", "Show answer", "Next question"]) {
    const result = await ask(q, { history, track: "punjab-9" });
    assert.match(result.related[0].id, /^punjab-9-/);
    history.push({ role: "user", content: q }, { role: "assistant", ...result });
  }
  const first = history[3], answer = history[5], next = history[7];
  const unit = corpus.find(t => t.id === first.related[0].id && t.unit === first.unit);
  assert.equal(answer.content, unit.questions[first.exercise].a);
  assert.match(first.content, /photosynthesis/);
  assert.equal(next.exercise, (first.exercise+1) % unit.questions.length);
  const roman = await ask("Sawal poochhein", {history, lang:"ur"});
  assert.equal(roman.practice, true);
  assert.match(roman.content, /Mashq/);
  assert.notEqual(first.content, next.content);
});
test("calculations use fixed operations only", async () => {
  assert.match((await ask("3 + 4")).content, /7/);
  assert.match((await ask("15% of 240")).content, /36/);
  assert.match((await ask("1 / 0")).content, /undefined/);
  assert.match((await ask("A car starts from rest and reaches 20 m/s in 5 seconds. Find its acceleration")).content, /4 m\/s²/);
  assert.notEqual((await ask("3+4;alert(1)")).mode, "calculation");
});
test("device AI never starts a download and releases the session", async () => {
  let created = 0, released = 0;
  try {
    globalThis.LanguageModel = {
      availability: async () => "downloadable",
      create: async () => { created++; return { prompt: async () => "On my device", destroy() { released++; } }; }
    };
    assert.equal((await ask("What is a variable?")).mode, "notes");
    assert.equal(created, 0);
    globalThis.LanguageModel.availability = async () => "available";
    const out = await ask("What is a variable?");
    assert.equal(out.mode, "device");
    assert.equal(out.content, "On my device");
    assert.equal(released, 1);
    await assert.rejects(ask("Explain a variable", { signal: AbortSignal.abort() }), { name: "AbortError" });
  } finally { delete globalThis.LanguageModel; }
});
