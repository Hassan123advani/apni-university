"use client";
// Draws one lesson picture by picture and sends it to film.py. That program copies this page into the website, only on the computer that makes the films.
import { useEffect, useState } from "react";
import { advance, Canvas, flushSync, useThree, type RootState } from "@react-three/fiber";
import { caption, type Lesson, type Timing } from "@/components/lesson/types";
import { Clock, Fit, KINDS, Room } from "./Stage";

type Lang = "en" | "ur";
type File = Lesson & { timing: Record<Lang, Timing> };
/** `before` and `after` are the seconds of the first and the last card, `said` is when every sentence of every step starts. */
type Job = { id: string; lang: Lang; title: string; subject: string; place: string; to: string; before: number; after: number; said: number[][][] };
type At = { file: File; scene: number; step: number };
type Pen = OffscreenCanvasRenderingContext2D;

const W = 1920, H = 1080, FPS = 30, FADE = .5, WIDE = 1520, NAVY = "#0a1230", GOLD = "#ffb648", SOFT = "#c9d4fb", SITE = "apni-university.vercel.app";
const LANGUAGE: Record<Lang, string> = { en: "English", ur: "Urdu" };
const END: Record<Lang, [string, string]> = { en: ["Now try it yourself", "Notes, quizzes and coding labs for every BSCS subject, free"], ur: ["Ab khud koshish karein", "BSCS ke har subject ke notes, quiz aur coding labs, bilkul muft"] };
const clock = { now: { current: { scene: 0, step: 0, since: 0 } }, calm: false };
let show: (at: At) => void, three: () => RootState, late = 0;

function Now() {
  const [at, setAt] = useState<At | null>(null), get = useThree(s => s.get); useEffect(() => { show = setAt; three = get; Object.assign(window, { film, three: get }); }, [get]);
  if (!at) return null; const s = at.file.scenes[at.scene], steps = s.steps || [], Kind = KINDS[s.k];
  return <group key={at.scene} position={[0, .2, 0]} scale={.86}><Kind s={s} step={at.step} past={steps.slice(0, at.step + 1)} cur={steps[at.step] || {}} pic={at.file.pic} /></group>;
}
/** Waits until all words and pictures of this step are there, so that nothing appears too late in the film. */
async function settled() {
  for (let i = 0; i < 600; i++) {
    let ready = true; three().scene.traverse(o => { const x = o as any, map = x.material?.map; if (x._isSyncing || x._needsSync || (map?.isTexture && !map.image)) ready = false; });
    if (ready) return; await new Promise(r => setTimeout(r, 5));
  }
  late++;
}

const sheet = (): [OffscreenCanvas, Pen] => { const o = new OffscreenCanvas(W, H); return [o, o.getContext("2d")!]; };
const font = (kind: "heading" | "body", weight: number, size: number) => `${weight} ${size}px ${getComputedStyle(document.documentElement).getPropertyValue("--font-" + kind)}, system-ui, sans-serif`;
const picture = async (src: string) => createImageBitmap(await (await fetch(src)).blob());
/** Breaks a text into lines that are about equally long. */
function lines(c: Pen, text: string, width: number) {
  const fill = (w: number) => { const rows = [""]; for (const x of text.split(" ")) { const last = rows.length - 1, t = `${rows[last]} ${x}`.trim(); if (!rows[last] || c.measureText(t).width <= w) rows[last] = t; else rows.push(x); } return rows; };
  const n = fill(width).length; let w = width; while (n > 1 && w > 300 && fill(w - 20).length === n) w -= 20; return fill(w);
}
const MARK = "Apni University", wide = (c: Pen, size: number) => { c.font = font("heading", 700, size * .72); return size * 1.32 + c.measureText(MARK).width; };
function brand(c: Pen, icon: ImageBitmap, x: number, y: number, size: number) {
  c.save(); c.beginPath(); c.roundRect(x, y, size, size, size * .22); c.clip(); c.drawImage(icon, x, y, size, size); c.restore();
  c.textAlign = "left"; c.textBaseline = "middle"; c.font = font("heading", 700, size * .72); c.fillText(MARK, x + size * 1.32, y + size * .53);
}
function backdrop(c: Pen, pic: ImageBitmap, zoom: number) { const k = Math.max(W / pic.width, H / pic.height) * zoom; c.drawImage(pic, (W - pic.width * k) / 2, (H - pic.height * k) / 2, pic.width * k, pic.height * k); }

/** The words on the first card. The picture behind them moves, so it is drawn for itself. */
function first(job: Job, icon: ImageBitmap) {
  const [o, c] = sheet(), g = c.createLinearGradient(0, H * .3, 0, H); g.addColorStop(0, "#0a123000"); g.addColorStop(.55, "#0a1230d9"); g.addColorStop(1, "#0a1230"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "#0a1230e6"; c.beginPath(); c.roundRect(64, 56, wide(c, 60) + 52, 100, 24); c.fill(); c.fillStyle = "#fff"; brand(c, icon, 88, 76, 60);
  let size = 128; do { size -= 6; c.font = font("heading", 800, size); } while (size > 74 && lines(c, job.title, 1400).length > 2);
  const rows = lines(c, job.title, 1400), y = H - 84 - rows.length * size * 1.1; c.textBaseline = "top"; rows.forEach((r, i) => c.fillText(r, 88, y + i * size * 1.1));
  c.font = font("heading", 600, 44); c.fillStyle = SOFT; c.fillText(job.subject, 90, y - 74);
  c.font = font("heading", 800, 44); const w = c.measureText(LANGUAGE[job.lang]).width + 72; c.fillStyle = GOLD; c.beginPath(); c.roundRect(W - 88 - w, H - 84 - 88, w, 84, 42); c.fill(); c.fillStyle = NAVY; c.textBaseline = "middle"; c.fillText(LANGUAGE[job.lang], W - 88 - w + 36, H - 84 - 44);
  c.font = font("heading", 600, 34); c.fillStyle = SOFT; c.textAlign = "right"; c.fillText(job.place, W - 88, H - 84 - 128); return o;
}
function last(job: Job, icon: ImageBitmap, pic: ImageBitmap) {
  const [o, c] = sheet(); c.filter = "blur(14px)"; backdrop(c, pic, 1.06); c.filter = "none"; c.fillStyle = "#0a1230d1"; c.fillRect(0, 0, W, H); const [big, small] = END[job.lang];
  c.fillStyle = "#fff"; brand(c, icon, (W - wide(c, 80)) / 2, 250, 80);
  c.textAlign = "center"; c.textBaseline = "middle"; c.font = font("heading", 800, 104); c.fillText(big, W / 2, 482); c.font = font("body", 500, 46); c.fillStyle = "#dfe6ff"; c.fillText(small, W / 2, 600);
  c.font = font("heading", 800, 58); const w = c.measureText(SITE).width + 120; c.fillStyle = GOLD; c.beginPath(); c.roundRect((W - w) / 2, 704, w, 124, 62); c.fill(); c.fillStyle = NAVY; c.fillText(SITE, W / 2, 768); return o;
}
/** The heading, the name of the university and the captions, which lie over the 3D room. */
function words(heading: string, said: string, icon: ImageBitmap) {
  const [o, c] = sheet(); c.shadowColor = NAVY; c.shadowBlur = 20; c.fillStyle = "#fff"; c.textBaseline = "top"; let size = 56; do { size -= 2; c.font = font("heading", 700, size); } while (c.measureText(heading).width > 1400 && size > 34); c.fillText(heading, 60, 46);
  c.fillStyle = SOFT; brand(c, icon, W - 60 - wide(c, 42), 52, 42); c.shadowBlur = 0; if (!said) return o;
  c.font = font("body", 500, 41); const rows = lines(c, said, WIDE), w = Math.max(...rows.map(r => c.measureText(r).width)) + 72, h = rows.length * 55 + 32, y = H - 42 - h;
  c.fillStyle = "#050a1ee0"; c.beginPath(); c.roundRect((W - w) / 2, y, w, h, 20); c.fill(); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; rows.forEach((r, i) => c.fillText(r, W / 2, y + 45 + i * 55)); return o;
}

/** Lays the words and the progress bar over the 3D room and changes the picture into the colours of a film (a brightness for every point, a colour for every four points). All of this happens on the graphics chip, and the picture is fetched three pictures later, so that the chip never has to wait. */
function press(ends: number[]) {
  const gl = new OffscreenCanvas(1, 1).getContext("webgl2", { antialias: false })!, w = W / 4, h = H * 1.5, size = w * h * 4, program = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`], [gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; uniform sampler2D picture, words; uniform float seen, time, ends[${ends.length}]; uniform bool plain; out vec4 o; const vec2 size = vec2(${W}., ${H}.); const vec3 light = vec3(.2126, .7152, .0722), gold = vec3(1., .714, .282);
vec3 at(float x, float y) {
  vec2 q = vec2(x, y) / size; vec3 c = texture(picture, q).rgb; if (plain) return c; vec4 w = texture(words, q) * seen; c = c * (1. - w.a) + w.rgb; if (y < size.y - 10.) return c;
  float all = size.x - ${(ends.length - 1) * 6}., left = 0., from = 0.; for (int i = 0; i < ${ends.length}; i++) { float wide = all * (ends[i] - from) / ends[${ends.length - 1}]; if (x >= left && x < left + wide) return x < left + wide * clamp((time - from) / (ends[i] - from), 0., 1.) ? gold : mix(c, vec3(1.), .22); left += wide + 6.; from = ends[i]; } return c; }
float bright(vec3 c) { return (dot(c, light) * 219. + 16.) / 255.; }
vec2 tint(vec3 c) { float y = dot(c, light); return (vec2((c.b - y) / 1.8556, (c.r - y) / 1.5748) * 224. + 128.) / 255.; }
void main() { vec2 p = floor(gl_FragCoord.xy); float x = p.x * 4., y = p.y;
  if (y < size.y) o = vec4(bright(at(x + .5, y + .5)), bright(at(x + 1.5, y + .5)), bright(at(x + 2.5, y + .5)), bright(at(x + 3.5, y + .5)));
  else { y = (y - size.y) * 2. + 1.; o = vec4(tint(at(x + 1., y)), tint(at(x + 3., y))); } }`]] as const) { const part = gl.createShader(kind)!; gl.shaderSource(part, text); gl.compileShader(part); if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(part)!); gl.attachShader(program, part); }
  gl.linkProgram(program); gl.useProgram(program); const place = (name: string) => gl.getUniformLocation(program, name); gl.uniform1i(place("words"), 1); gl.uniform1fv(place("ends"), ends); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const [seen, time, plain] = ["seen", "time", "plain"].map(place);
  for (const unit of [1, 0]) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  const out = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, out); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer()); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, out); gl.viewport(0, 0, w, h);
  const free = Array.from({ length: 3 }, () => { const b = gl.createBuffer()!; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, size, gl.STREAM_READ); return b; }), waiting: [WebGLBuffer, WebGLSync][] = [];
  const later = new MessageChannel(); let wake = () => {}; later.port1.onmessage = () => wake(); const soon = () => new Promise<void>(r => { wake = r; later.port2.postMessage(0); });
  /** The oldest picture. */
  const take = async () => { const [b, done] = waiting.shift()!, to = new Uint8Array(size); while (gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED) await soon(); gl.deleteSync(done); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, to); free.push(b); return to; };
  const load = (unit: number, from: TexImageSource) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from); };
  /** One picture: the room with the words over it, or a finished card. */
  const put = (from: TexImageSource, lesson?: { seen: number; time: number }) => {
    load(0, from); gl.uniform1i(plain, lesson ? 0 : 1); if (lesson) { gl.uniform1f(seen, lesson.seen); gl.uniform1f(time, lesson.time); } gl.drawArrays(gl.TRIANGLES, 0, 3);
    const b = free.pop()!; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); waiting.push([b, gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!]); gl.flush();
  };
  return { put, take, words: (from: OffscreenCanvas) => load(1, from), full: () => !free.length, left: () => waiting.length };
}

async function film(job: Job) {
  const file: File = await (await fetch(`/lessons/${job.id}.json`)).json(), time = file.timing[job.lang], began = performance.now(); late = 0;
  await Promise.all([font("heading", 800, 40), font("heading", 700, 40), font("heading", 600, 40), font("body", 500, 40)].map(f => document.fonts.load(f)));
  const [pic, icon] = await Promise.all([picture(file.pic), picture("/icon-192.png")]), front = first(job, icon), back = last(job, icon, pic);
  const steps = time.scenes.flatMap((s, scene) => s.map((from, step) => ({ from, scene, step }))), ends = time.scenes.map((_, i) => time.scenes[i + 1]?.[0] ?? time.length);
  // a caption has two lines at most, so a long step is shown sentence by sentence, and a very long sentence in two halves
  const [, pen] = sheet(); pen.font = font("body", 500, 41); const fits = (text: string) => lines(pen, caption(text.trim(), job.lang), WIDE).length < 3;
  const cues = steps.flatMap(({ scene, step }, k) => {
    const bits = file.scenes[scene][job.lang].split("|")[step].match(/[^.?!।]+[.?!।]*/g)!.filter(x => x.trim()), starts = job.said[scene][step], end = steps[k + 1]?.from ?? time.length, out: { from: number; text: string }[] = [];
    const add = (text: string, from: number, to: number) => {
      const x = out[out.length - 1]; if (x && (!/^\s/.test(text) || fits(x.text + text))) { x.text += text; return; }
      if (fits(text)) { out.push({ from, text }); return; }
      const at = (mark: RegExp) => [...text.matchAll(mark)].map(m => m.index + m[0].length - 1).filter(i => Math.abs(i / text.length - .5) < .3), places = at(/, /g), p = (places.length ? places : at(/ /g)).reduce((a, b) => Math.abs(b - text.length / 2) < Math.abs(a - text.length / 2) ? b : a), half = from + (to - from) * p / text.length;
      out.push({ from, text: text.slice(0, p) }); add(text.slice(p), half, to);
    };
    bits.forEach((b, i) => add(b, starts[i], starts[i + 1] ?? end)); return out.map(x => ({ from: x.from, said: caption(x.text.trim(), job.lang) }));
  });
  const paper = new OffscreenCanvas(W, H), c = paper.getContext("2d", { alpha: false })!, chip = press(ends), parts: Uint8Array<ArrayBuffer>[] = []; c.imageSmoothingQuality = "high"; let wrong: unknown = null, sent: Promise<unknown> = Promise.resolve(), k = 0, over = front;
  const maker = new VideoEncoder({ output: x => { const b = new Uint8Array(x.byteLength); x.copyTo(b); parts.push(b); }, error: e => { wrong = e; } }), colorSpace: VideoColorSpaceInit = { primaries: "bt709", transfer: "bt709", matrix: "bt709", fullRange: false };
  maker.configure({ codec: "avc1.640028", width: W, height: H, bitrate: 2.4e7, framerate: FPS, hardwareAcceleration: "prefer-hardware", latencyMode: "quality", avc: { format: "annexb" } }); // nearly without loss: ffmpeg makes the small film
  const send = async () => { await sent; if (wrong) throw wrong; sent = fetch(job.to, { method: "POST", body: new Blob(parts.splice(0)) }).then(r => { if (!r.ok) throw new Error("film.py said " + r.status); }).catch(e => { wrong = e; }); };
  const collect = async () => {
    const data = await chip.take(), f = new VideoFrame(data, { format: "NV12", codedWidth: W, codedHeight: H, timestamp: Math.round(k * 1e6 / FPS), duration: Math.round(1e6 / FPS), colorSpace, transfer: [data.buffer] } as VideoFrameBufferInit); maker.encode(f, { keyFrame: k % 60 === 0 }); f.close();
    while (maker.encodeQueueSize > 6) await new Promise(r => maker.addEventListener("dequeue", r, { once: true })); if (wrong) throw wrong; if (++k % 60 === 0) await send();
  };
  const frames = Math.round((job.before + time.length + job.after) * FPS); let at = -1, cue = -2;
  for (let n = 0; n < frames; n++) {
    const now = n / FPS, t = now - job.before, end = t - time.length, seen = Math.max(0, Math.min(1, t / .3)), stage = t > -FADE && end < .3; if (chip.full()) await collect();
    if (stage) {
      const i = Math.max(0, steps.findLastIndex(s => s.from <= t + .05)), q = cues.findLastIndex(x => x.from <= t + .05), scene = steps[i].scene;
      if (i !== at) { flushSync(() => show({ file, scene, step: steps[i].step })); await settled(); }
      if (i !== at || q !== cue) { at = i; cue = q; over = words(file.scenes[scene].h, cues[q]?.said || "", icon); chip.words(over); }
      advance(t + FADE); if (t >= 0 && end <= 0) { chip.put(three().gl.domElement, { seen, time: t }); continue; }
    }
    // the cards and the way into and out of the lesson are painted
    if (stage) { c.drawImage(three().gl.domElement, 0, 0); c.globalAlpha = seen; c.drawImage(over, 0, 0); c.globalAlpha = 1; }
    if (t < 0) { c.globalAlpha = Math.min(1, -t / FADE); backdrop(c, pic, 1 + now * .02); c.drawImage(front, 0, 0); c.globalAlpha = 1; }
    if (end > 0) { c.globalAlpha = Math.min(1, end / .3); c.fillStyle = NAVY; c.fillRect(0, 0, W, H); c.globalAlpha = Math.max(0, Math.min(1, (end - .3) / FADE)); c.drawImage(back, 0, 0); c.globalAlpha = 1; }
    chip.put(paper);
  }
  while (chip.left()) await collect(); await maker.flush(); maker.close(); await send(); await sent; if (wrong) throw wrong; return { frames, seconds: (performance.now() - began) / 1000, late };
}

export default function Page() {
  return <div style={{ width: W, height: H }}><Canvas frameloop="never" dpr={1} camera={{ fov: 40, position: [0, .35, 9.6] }} gl={{ antialias: true, powerPreference: "high-performance" }}><Clock.Provider value={clock}><Fit /><Room /><Now /></Clock.Provider></Canvas></div>;
}
