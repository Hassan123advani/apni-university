// Five teaching steps per silent film. Sharp supplies intra-coded VP8 frames
// in WebP files. Store these directly as timestamped keyframes in WebM.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../public/", import.meta.url));
const data = async name => JSON.parse(await readFile(new URL("../src/data/" + name + ".json", import.meta.url), "utf8"));
const [clips, { subjects }] = await Promise.all([data("clips"), data("courses")]);
await mkdir(out + "explain", { recursive: true });

const hex = h => Buffer.from(h, "hex");
const num = n => hex(n.toString(16).padStart(Math.ceil(n.toString(16).length / 2) * 2, "0"));
function element(id, ...values) {
  const body = Buffer.concat(values.map(v => Buffer.isBuffer(v) ? v : typeof v === "number" ? num(v) : Buffer.from(v)));
  let width = 1;
  while (body.length >= 2 ** (width * 7) - 1) width++;
  return Buffer.concat([hex(id), num(2 ** (width * 7) + body.length), body]);
}

function film(frames, seconds) {
  const el = element, length = Buffer.alloc(8);
  length.writeDoubleBE(seconds * 1000);
  const header = el("1a45dfa3", el("4286", 1), el("42f7", 1), el("42f2", 4), el("42f3", 8),
    el("4282", "webm"), el("4287", 2), el("4285", 2));
  const info = el("1549a966", el("2ad7b1", 1000000), el("4d80", "Taleem"), el("5741", "Taleem"), el("4489", length));
  const ms = seconds * 1000 / frames.length;
  const tracks = el("1654ae6b", el("ae", el("d7", 1), el("73c5", 1), el("83", 1), el("86", "V_VP8"),
    el("23e383", ms * 1e6), el("e0", el("b0", 1152), el("ba", 648))));
  let offset = info.length + tracks.length;
  const cues = [];
  const clusters = frames.map((image, i) => {
    const at = image.indexOf("VP8 ", 12);
    if (at < 12) throw new Error("Expected a lossy VP8 frame");
    const payload = image.subarray(at + 8, at + 8 + image.readUInt32LE(at + 4));
    const cluster = el("1f43b675", el("e7", i * ms), el("a0", el("a1", hex("81000000"), payload), el("9b", ms)));
    cues.push(el("bb", el("b3", i * ms), el("b7", el("f7", 1), el("f1", offset))));
    offset += cluster.length;
    return cluster;
  });
  return Buffer.concat([header, el("18538067", info, tracks, ...clusters, el("1c53bb6b", ...cues))]);
}

const esc = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const labels = ["The idea", "Example", "Step by step", "Your turn", "Solution"];
function screen(title, words, index) {
  const rows = [""];
  for (const word of words.split(/\s+/)) {
    if ((rows.at(-1) + " " + word).length > 46) rows.push("");
    rows[rows.length - 1] = (rows.at(-1) + " " + word).trim();
  }
  const size = rows.length > 6 ? 31 : 36;
  const text = (x, y, n, color, t, bold = false) => '<text x="' + x + '" y="' + y + '" fill="' + color + '" font-size="' + n + '" font-weight="' + (bold ? 700 : 400) + '">' + esc(t) + '</text>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1152" height="648" font-family="DejaVu Sans, Arial, sans-serif">' +
    '<rect width="1152" height="648" fill="#0e1c36"/><rect x="64" y="122" width="1024" height="438" rx="24" fill="#192f54"/>' +
    text(72, 79, 29, "#93bcff", "TALEEM", true) + text(248, 79, 29, "white", title, true) +
    text(110, 196, 32, index === 4 ? "#70e1b5" : "#ffca70", "0" + (index + 1) + "   /   " + labels[index], true) +
    rows.map((line, j) => text(110, 272 + j * (size + 10), size, "white", line)).join("") +
    labels.map((_, i) => '<rect x="' + (64 + 206 * i) + '" y="592" width="194" height="8" rx="4" fill="' + (i <= index ? "#548dff" : "#314765") + '"/>').join("") + '</svg>';
  return Buffer.from(svg);
}
for (const subject of subjects) {
  for (const t of subject.topics) {
    const clip = clips[t._id];
    if (!clip) continue;
    const notes = t.notes.split("\n\n").filter(p => !/^(###|\*)/.test(p));
    const steps = [...notes, t.questions[0].a];
    if (steps.length !== 5) throw new Error("Expected five steps in " + t._id);
    const frames = await Promise.all(steps.map((step, i) => sharp(screen(t.title, step, i)).webp({ quality: 91 }).toBuffer()));
    const file = out + "explain/" + t._id;
    await writeFile(file + ".webm", film(frames, clip.seconds));
    await writeFile(file + ".webp", frames[0]);
  }
}
const mark = await readFile(out + "taleem.svg");
for (const n of [192, 512]) await sharp(mark, { density: 600 }).resize(n, n).png().toFile(out + "taleem-" + n + ".png");
const logo = await sharp(mark, { density: 400 }).resize(208, 208).png().toBuffer();
const share = Buffer.from('<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#0e1c36"/><g font-family="sans-serif"><text x="435" y="330" font-size="116" font-weight="bold" fill="white">TALEEM</text><text x="441" y="400" fill="#96baff" font-size="35" letter-spacing="8">DIGITAL LEARNING</text></g></svg>');
await sharp(share).composite([{ input: logo, left: 176, top: 211 }]).png().toFile(out + "taleem-share.png");
console.log("Built Taleem artwork and", Object.keys(clips).length, "video lessons");
