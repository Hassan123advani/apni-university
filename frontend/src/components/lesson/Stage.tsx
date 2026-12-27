"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { createContext, memo, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Text as Troika, preloadFont } from "troika-three-text";
import type { Now, Scene, Step } from "./types";

const HEAD = "/fonts/head.ttf", MONO = "/fonts/mono.ttf";
const INK = "#2f52ec", DEEP = "#2b3f94", WARM = "#ffb648", GOOD = "#2fbf8f", BAD = "#f0647c", PALE = "#dfe6ff", DIM = "#25346f";
const COLORS: Record<string, string> = { ink: INK, warm: WARM, good: GOOD, bad: BAD, pale: PALE, dim: DIM, deep: DEEP };
const Clock = createContext<{ now: React.RefObject<Now>; calm: boolean }>(null!);
type P3 = [number, number, number];
const ease = (d: number, k = 7) => 1 - Math.exp(-k * Math.min(d, .1));
const list = (x: unknown): string[] => x === undefined || x === null ? [] : Array.isArray(x) ? x.map(String) : [String(x)];

/** Text in the 3D room. It shrinks by itself so it never leaves its box. */
function Label({ text, at = [0, 0, 0], size = .3, color = "#ffffff", width = 9, mono, left, fit }: { text: string; at?: P3; size?: number; color?: string; width?: number; mono?: boolean; left?: boolean; fit?: number }) {
  const mesh = useMemo(() => new Troika(), []), invalidate = useThree(s => s.invalidate);
  useLayoutEffect(() => {
    const t = mesh as any; t.font = mono ? MONO : HEAD; t.text = text; t.fontSize = size; t.color = color; t.maxWidth = width; t.anchorX = left ? "left" : "center"; t.anchorY = "middle"; t.textAlign = left ? "left" : "center"; t.lineHeight = 1.18; t.whiteSpace = mono ? "nowrap" : "normal";
    const shrink = () => { const i = t.textRenderInfo, b = i && [i.visibleBounds[0], i.blockBounds[1], i.visibleBounds[2], i.blockBounds[3]]; if (b) { const k = Math.min(1, width / Math.max(.01, b[2] - b[0]), fit ? fit / Math.max(.01, b[3] - b[1]) : 1); t.scale.setScalar(k); } invalidate(); };
    t.sync(shrink); if (t.textRenderInfo) shrink(); // a new colour alone does not start a new layout
  }, [mesh, text, size, color, width, mono, left, fit, invalidate]);
  useEffect(() => () => mesh.dispose(), [mesh]);
  return <primitive object={mesh} position={at} />;
}
const boxes = new Map<string, THREE.BufferGeometry>();
const box = (w: number, h: number, d: number, r = .09) => { const k = [w, h, d, r].join(); if (!boxes.has(k)) boxes.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1))); return boxes.get(k)!; };

/** A solid block that glides to where it should be, pops in, and glows when it is being talked about. */
function Block({ at, size = [1.2, 1.2, .5], text, sub, tone = "deep", lit, show = true, mono, delay = 0, textSize = .34, spin }: { at: P3; size?: P3; text?: string; sub?: string; tone?: string; lit?: boolean; show?: boolean; mono?: boolean; delay?: number; textSize?: number; spin?: boolean }) {
  const g = useRef<THREE.Group>(null), m = useRef<THREE.MeshStandardMaterial>(null), age = useRef(0), first = useRef(true), color = useMemo(() => new THREE.Color(COLORS[lit ? "ink" : tone] || tone), [tone, lit]);
  useFrame((s, d) => {
    if (!g.current || !m.current) return; age.current += d; const o = g.current, k = ease(d);
    if (first.current) { o.position.set(at[0], at[1] - .6, at[2] - 1); o.scale.setScalar(.001); first.current = false; }
    o.position.x += (at[0] - o.position.x) * k; o.position.y += (at[1] - o.position.y) * k; o.position.z += (at[2] + (lit ? .35 : 0) - o.position.z) * k;
    const want = show && age.current > delay ? lit ? 1.06 : 1 : .001; o.scale.setScalar(o.scale.x + (want - o.scale.x) * ease(d, 8)); o.visible = o.scale.x > .01;
    o.rotation.y = spin ? Math.sin(s.clock.elapsedTime * .7 + at[0]) * .22 : 0;
    m.current.color.lerp(color, k); m.current.emissive.lerp(color, k); m.current.emissiveIntensity += ((lit ? .55 : .12) - m.current.emissiveIntensity) * k;
  });
  const dark = !lit && ["warm", "pale", "good"].includes(tone);
  return <group ref={g}><mesh geometry={box(...size)}><meshStandardMaterial ref={m} color={color} roughness={lit ? .62 : .34} metalness={.18} /></mesh>
    {text !== undefined && <Label key={"t" + text} text={text} at={[0, sub ? size[1] * .13 : 0, size[2] / 2 + .02]} size={textSize} width={size[0] * .88} fit={size[1] * (sub ? .5 : .82)} mono={mono} color={dark ? "#0c1533" : "#ffffff"} />}
    {sub && <Label text={sub} at={[0, -size[1] * .29, size[2] / 2 + .02]} size={textSize * .62} width={size[0] * .88} fit={size[1] * .36} color={dark ? "#26345f" : "#c9d4fb"} />}</group>;
}
/** A glowing pipe between two points, with balls running along it when something flows. */
function Pipe({ a, b, on, flow, back, label, arrow = true, show = true, bend = 0 }: { a: P3; b: P3; on?: boolean; flow?: boolean; back?: boolean; label?: string; arrow?: boolean; show?: boolean; bend?: number }) {
  const { curve, tip, turn, mid, off } = useMemo(() => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), side = new THREE.Vector3(-dir.y, dir.x, 0).normalize().multiplyScalar(bend), m = A.clone().add(B).multiplyScalar(.5).add(side), curve = new THREE.QuadraticBezierCurve3(A, m, B), tan = curve.getTangent(1);
    const n = new THREE.Vector3(-dir.y, dir.x, 0).normalize(); if (!bend && (n.y < -.01 || (Math.abs(n.y) < .01 && n.x < 0))) n.negate(); /* on a bent pipe the label stays outside the bend */ const k = .24 + Math.max(.3, (label || "").length * .068) * Math.abs(n.x); const low = bend || Math.abs(n.x) < .35 ? n.y * k : n.y * k * (1 - .55 * Math.min(1, (Math.abs(n.x) - .35) / .35)); return { off: [Math.abs(n.x) < .35 ? n.x * k : (k - n.y * low) / n.x, low], curve, tip: B, turn: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan), mid: curve.getPoint(.5) };
  }, [a, b, bend, label]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, bend ? 20 : 2, .035, 6), [curve, bend]), balls = useRef<THREE.Group>(null), g = useRef<THREE.Group>(null), color = on || flow ? WARM : "#6f84cf"; useEffect(() => () => geo.dispose(), [geo]);
  useFrame(s => { if (g.current) g.current.visible = show; balls.current?.children.forEach((c, i) => { const p = (s.clock.elapsedTime * .55 + i / 3) % 1; curve.getPoint(back ? 1 - p : p, c.position); }); });
  return <group ref={g}><mesh geometry={geo}><meshStandardMaterial color={color} emissive={color} emissiveIntensity={on || flow ? .7 : .25} /></mesh>
    {arrow && <mesh position={tip} quaternion={turn}><coneGeometry args={[.12, .28, 12]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.5} /></mesh>}
    {flow && <group ref={balls}>{[0, 1, 2].map(i => <mesh key={i}><sphereGeometry args={[.1, 14, 10]} /><meshStandardMaterial color="#fff" emissive={WARM} emissiveIntensity={1.2} /></mesh>)}</group>}
    {label && <Label text={label} at={[mid.x + off[0], mid.y + off[1], .3]} size={.25} color={on || flow ? WARM : "#c9d4fb"} width={2.6} />}</group>;
}

type Props = { s: Scene; step: number; past: Step[]; cur: Step };
const merged = (past: Step[], key: string) => Object.assign({}, ...past.map(p => p[key] || {})) as Record<string, string>;
const latest = <T,>(past: Step[], key: string, none: T) => { for (let i = past.length - 1; i >= 0; i--) if (past[i][key] !== undefined) return past[i][key] as T; return none; };

/** Cells in a line: variables, arrays, memory, strings, tapes. Steps: hi, set, swap, ptr, add, cut. */
function Row({ s, past, cur }: Props) {
  const cells = s.cells as string[], names = s.names as string[] | undefined, hi = list(cur.hi), set = merged(past, "set"), ptr = latest<Record<string, number>>(past, "ptr", {}), n = cells.length, w = Math.min(1.75, 9.4 / n), order = cells.map((_, i) => i);
  for (const p of past) if (p.swap) { const [a, b] = p.swap as number[]; [order[a], order[b]] = [order[b], order[a]]; }
  const upTo = latest(past, "upto", n), cut = new Set(past.flatMap(p => list(p.cut)));
  return <>{cells.map((c, i) => { const at = order.indexOf(i), x = (at - (n - 1) / 2) * (w + .12); return <Block key={i} at={[x, .35, 0]} size={[w, w * 1.05, w * .6]} text={set[i] ?? c} mono tone={cut.has(String(i)) ? "dim" : (s.tones as string[])?.[i] || "deep"} lit={hi.includes(String(at))} show={at < upTo} delay={i * .09} textSize={w * .34} />; })}
    {cells.map((_, i) => i < upTo && <Label key={i} text={names?.[i] ?? (s.idx === false ? "" : String(i))} at={[(i - (n - 1) / 2) * (w + .12), .35 - w * .82, .2]} size={Math.min(.36, w * .24)} color="#aebcf2" width={w * 1.05} />)}
    {Object.entries(ptr).map(([k, i], j) => <Pointer key={k} name={k} x={(i - (n - 1) / 2) * (w + .12)} y={w * .85 + .5} tone={j ? GOOD : WARM} />)}</>;
}
function Pointer({ name, x, y, tone }: { name: string; x: number; y: number; tone: string }) {
  const g = useRef<THREE.Group>(null); useFrame((s, d) => { if (g.current) { g.current.position.x += (x - g.current.position.x) * ease(d, 6); g.current.position.y = y + Math.sin(s.clock.elapsedTime * 3) * .06; } });
  return <group ref={g} position={[x, y, .2]}><mesh rotation={[Math.PI, 0, 0]}><coneGeometry args={[.16, .34, 14]} /><meshStandardMaterial color={tone} emissive={tone} emissiveIntensity={.6} /></mesh><Label text={name} at={[0, .42, 0]} size={.32} color={tone} width={3} /></group>;
}
/** Boxes joined by pipes: flowcharts, trees, networks, machines. nodes: {id: [label, x, y, tone?, w?]}, edges: "a>b:label". Steps: on, flow, put, show. */
function Graph({ s, past, cur }: Props) {
  const nodes = s.nodes as Record<string, [string, number, number, string?, number?]>, edges = (s.edges as string[] || []).map(e => { const [, a, dir, b, , l] = e.match(/^([^<>~:]+)([>~])([^:]+)(:(.*))?$/) || []; return { id: `${a}${dir}${b}`, a, b, dir, l }; }), on = list(cur.on), flow = list(cur.flow), put = merged(past, "put"), tone = merged(past, "tone"), seen = new Set(past.flatMap(p => list(p.show))), gone = new Set(past.flatMap(p => list(p.gone))), grow = past.some(p => p.show) || (s.steps || []).some(p => p.show), has = (id: string) => !gone.has(id) && (!grow || seen.has(id)), size = (id: string): P3 => { const n = nodes[id], h = (s.nh as number) || .86; return [n[4] || (s.nw as number) || 1.9, h, .5]; };
  const edge = (from: string, to: string): P3 => { const [, x, y] = nodes[from], [, X, Y] = nodes[to], [w, h] = size(to), dx = x - X, dy = y - Y, k = Math.min(Math.abs(dx) > .001 ? (w / 2 + .16) / Math.abs(dx) : 9, Math.abs(dy) > .001 ? (h / 2 + .16) / Math.abs(dy) : 9, .48); return [X + dx * k, Y + dy * k, 0]; };
  return <>{edges.map(e => { const two = edges.some(x => x.a === e.b && x.b === e.a); return e.a === e.b ? <Loop key={e.id} at={nodes[e.a]} h={size(e.a)[1]} label={e.l} on={on.includes(e.id) || flow.includes(e.id)} show={has(e.a)} /> : <Pipe key={e.id} a={edge(e.b, e.a)} b={edge(e.a, e.b)} label={e.l} arrow={e.dir === ">"} on={on.includes(e.id)} flow={flow.includes(e.id) || flow.includes("-" + e.id)} back={flow.includes("-" + e.id)} show={has(e.a) && has(e.b) && !gone.has(e.id)} bend={two ? .42 : 0} />; })}
    {Object.entries(nodes).map(([id, n], i) => <Block key={id} at={[n[1], n[2], 0]} size={size(id)} text={put[id] ?? n[0]} tone={tone[id] || n[3] || "deep"} lit={on.includes(id)} show={has(id)} delay={i * .07} textSize={.3} />)}</>;
}
function Loop({ at, h, label, on, show }: { at: [string, number, number, ...unknown[]]; h: number; label?: string; on: boolean; show: boolean }) {
  const c = on ? WARM : "#6f84cf"; return show ? <group position={[at[1], at[2] + h / 2 + .22, 0]}><mesh rotation={[0, 0, -.6]}><torusGeometry args={[.34, .035, 8, 28, Math.PI * 1.5]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={.5} /></mesh>{label && <Label text={label} at={[0, .58, 0]} size={.25} color={on ? WARM : "#c9d4fb"} width={2} />}</group> : null;
}
/** Slabs on top of each other: stacks, layers, memory. Steps: push, pop, hi, upto. */
function Stack({ s, past, cur }: Props) {
  const items: string[][] = (s.layers as string[] || []).map(x => x.split("~")); for (const p of past) { for (let i = 0; i < Number(p.pop || 0); i++) items.pop(); for (const x of list(p.push)) items.push(x.split("~")); }
  const total = Math.max(items.length, (s.room as number) || 0, 1), h = Math.min(.86, 4.4 / total - .07), hi = list(cur.hi), upTo = latest(past, "upto", 99), w = (s.w as number) || 4.8;
  const notes = [...list(s.layers), ...(s.steps || []).flatMap(p => list(p.push))].map(x => (x.split("~")[1] || "").length), side = Math.min(3.6, Math.max(0, ...notes) * .15); // room for the notes beside the stack, so that both stay in the middle together
  return <group rotation={[.1, -.32, 0]} position={[side ? -(side + .75) / 2 : 0, 0, 0]}>{!items.length && <><mesh geometry={box(w, .12, 1.7, .05)} position={[0, -2.25, 0]}><meshStandardMaterial color="#2a4aa6" roughness={.5} /></mesh><Label key="empty" text="empty" at={[0, -1.05, .8]} size={.42} color="#c9d4fb" /></>}{items.map(([t, sub], i) => <Block key={i + t} at={[0, -2.25 + h / 2 + i * (h + .07), 0]} size={[w, h, 1.7]} text={t} tone={["deep", "#24408f", "#2a4aa6"][i % 3]} lit={hi.includes(String(i)) || (hi.includes("top") && i === items.length - 1)} show={i < upTo} delay={i * .1} textSize={Math.min(.34, h * .5)} />)}
    {items.map(([, sub], i) => sub && i < upTo && <Label key={i + sub} text={sub} at={[w / 2 + .75, -2.25 + h / 2 + i * (h + .07), .8]} size={.26} left width={3.6} color={hi.includes(String(i)) ? WARM : "#c9d4fb"} />)}</group>;
}
/** A code screen. Steps: line (numbers to light up), out (text printed), vars. */
function Code({ s, past, cur }: Props) {
  const lines = (s.code as string).split("\n"), lit = list(cur.line).map(Number), out = past.map(p => p.out).filter(x => x !== undefined).join((s.join as string) ?? "\n"), vars = Object.entries(merged(past, "vars")), side = vars.length > 0 || (s.steps || []).some(p => p.vars), hasOut = (s.steps || []).some(p => p.out !== undefined);
  const W = side ? 7 : 8.8, room = hasOut ? 3.9 : 5, long = Math.max(...lines.map(l => l.length), 18), f = Math.min(.34, (W - 1) / long / .62, (room - .5) / lines.length / 1.45), lh = f * 1.45, H = Math.min(room, lines.length * lh + .7), y0 = H / 2 - .32 - lh / 2, g = useRef<THREE.Group>(null), bar = useRef<THREE.Mesh>(null), X = side ? -1.65 : 0, Y = hasOut ? 2.7 - H / 2 : .2;
  useFrame((st, d) => { if (g.current) g.current.rotation.y += (Math.sin(st.clock.elapsedTime * .35) * .05 + (side ? .1 : 0) - g.current.rotation.y) * ease(d, 3); if (bar.current && lit.length) { const a = Math.min(...lit), b = Math.max(...lit); bar.current.position.y += (y0 - (a + b - 2) / 2 * lh - bar.current.position.y) * ease(d); bar.current.scale.y += ((b - a + 1) - bar.current.scale.y) * ease(d); } if (bar.current) bar.current.visible = lit.length > 0; });
  return <><group ref={g} position={[X, Y, 0]}><mesh geometry={box(W, H, .22, .16)}><meshStandardMaterial color="#0a1230" roughness={.5} metalness={.3} /></mesh><mesh ref={bar} position={[0, y0, .13]}><planeGeometry args={[W - .2, lh]} /><meshBasicMaterial color={INK} transparent opacity={.6} /></mesh>
      {lines.map((l, i) => <group key={i}><Label text={String(i + 1)} at={[-W / 2 + .3, y0 - i * lh, .15]} size={f * .75} color="#5b6db0" mono width={1} /><Label text={l.replace(/ /g, "\u00a0") || " "} at={[-W / 2 + .62, y0 - i * lh, .15]} size={f} color={lit.includes(i + 1) ? "#fff" : /^\s*(\/\/|#(?!include)|--)/.test(l) ? "#7f93d8" : "#c6d2ff"} mono left width={W - .8} /></group>)}</group>
    {hasOut && <group position={[X, 2.7 - H - .82, .1]}><mesh geometry={box(W, 1.25, .2, .12)}><meshStandardMaterial color="#071a1c" roughness={.5} /></mesh><Label text="Output" at={[-W / 2 + .3, .4, .13]} size={.2} color="#7fd8bb" left width={3} />{out && <Label key={out} text={out.replace(/ /g, "\u00a0")} at={[-W / 2 + .3, -.12, .13]} size={.3} color="#c8ffe9" mono left width={W - .6} fit={.75} />}</group>}
    {vars.map(([k, v], i) => <group key={k}><Block at={[3.85, 1.75 - i * 1.36, .3]} size={[1.9, .95, .7]} text={v} mono tone="warm" lit={!!(cur.vars as Record<string, string>)?.[k]} textSize={.36} /><Label text={k} at={[3.85, 2.42 - i * 1.36, 1.05]} size={.25} color={WARM} width={2.2} /></group>)}</>;
}
/** Idea cards that turn in one by one. items: "Title~text". Steps show one more card, or name them with on. */
function Cards({ s, step, cur }: Props) {
  const items = (s.items as string[]).map(x => x.split("~")), n = items.length, cols = n <= 3 ? n : n === 4 ? 2 : 3, rows = Math.ceil(n / cols), w = Math.min(4.4, 10.4 / cols - .3), h = rows === 1 ? 3 : 2.05, on = cur.on !== undefined ? list(cur.on).map(Number) : [step], all = s.all as boolean;
  return <>{items.map(([t, d], i) => { const r = Math.floor(i / cols), c = i % cols, inRow = r === rows - 1 ? n - r * cols : cols; return <Card key={i} at={[(c - (inRow - 1) / 2) * (w + .3), ((rows - 1) / 2 - r) * (h + .28), 0]} w={w} h={h} title={t} text={d} lit={on.includes(i)} show={all || i <= Math.max(step, ...on)} delay={i * .06} />; })}</>;
}
function Card({ at, w, h, title, text, lit, show, delay }: { at: P3; w: number; h: number; title: string; text?: string; lit: boolean; show: boolean; delay: number }) {
  const g = useRef<THREE.Group>(null), m = useRef<THREE.MeshStandardMaterial>(null), age = useRef(0), c = useMemo(() => new THREE.Color(lit ? INK : DEEP), [lit]);
  useFrame((s, d) => { const o = g.current; if (!o || !m.current) return; age.current += d; const go = show && age.current > delay, k = ease(d, 6); o.scale.setScalar(o.scale.x + ((go ? 1 : .001) - o.scale.x) * k); o.rotation.y += ((go ? Math.sin(s.clock.elapsedTime * .6 + at[0]) * .05 : -1.6) - o.rotation.y) * k; o.position.z += ((lit ? .5 : 0) - o.position.z) * k; o.visible = o.scale.x > .01; m.current.color.lerp(c, k); m.current.emissive.lerp(c, k); });
  return <group ref={g} position={at} scale={.001}><mesh geometry={box(w, h, .35, .18)}><meshStandardMaterial ref={m} color={DEEP} emissiveIntensity={.3} roughness={.4} metalness={.15} /></mesh><Label text={title} at={[0, text ? h * .24 : 0, .2]} size={.38} width={w - .4} fit={text ? h * .36 : h * .8} color={lit ? "#fff" : WARM} />{text && <Label text={text} at={[0, -h * .16, .2]} size={.27} width={w - .45} fit={h * .52} color="#dfe6ff" />}</group>;
}
/** Solid columns. Steps: hi, set, swap, done. */
function Bars({ s, past, cur }: Props) {
  const v = [...(s.values as number[])], names = [...(s.names as string[] || v.map(String))], id = v.map((_, i) => i), done = new Set(past.flatMap(p => list(p.done))), hi = list(cur.hi); for (const p of past) { if (p.set) for (const [i, x] of Object.entries(p.set as object)) v[Number(i)] = Number(x); if (p.swap) { const [a, b] = p.swap as number[]; [v[a], v[b]] = [v[b], v[a]]; [names[a], names[b]] = [names[b], names[a]]; [id[a], id[b]] = [id[b], id[a]]; } }
  const max = (s.max as number) || Math.max(...(s.values as number[]), ...v), n = v.length, w = Math.min(1.1, 9 / n * .78), gap = 9.4 / Math.max(n, 5);
  return <>{id.map((who, i) => ({ who, i })).sort((a, b) => a.who - b.who).map(({ who, i }) => <Bar key={who} x={(i - (n - 1) / 2) * gap} h={Math.max(.12, v[i] / max * 4)} w={w} name={names[i]} value={s.nums === false ? "" : String(v[i]) + ((s.unit as string) || "")} lit={hi.includes(String(i))} done={done.has(String(i))} />)}</>;
}
function Bar({ x, h, w, name, value, lit, done }: { x: number; h: number; w: number; name: string; value: string; lit: boolean; done: boolean }) {
  const g = useRef<THREE.Group>(null), b = useRef<THREE.Mesh>(null), top = useRef<THREE.Group>(null), m = useRef<THREE.MeshStandardMaterial>(null), c = useMemo(() => new THREE.Color(lit ? WARM : done ? GOOD : INK), [lit, done]);
  useFrame((_, d) => { if (!g.current || !b.current || !m.current || !top.current) return; const k = ease(d, 5); g.current.position.x += (x - g.current.position.x) * k; g.current.position.z += ((lit ? .7 : 0) - g.current.position.z) * k; b.current.scale.y += (h - b.current.scale.y) * k; b.current.position.y = -2.1 + b.current.scale.y / 2; top.current.position.y = -2.1 + b.current.scale.y + .3; m.current.color.lerp(c, k); m.current.emissive.lerp(c, k); });
  return <group ref={g} position={[x, 0, 0]}><mesh ref={b} scale={[1, .01, 1]} geometry={box(w, 1, w, .02)}><meshStandardMaterial ref={m} color={INK} emissiveIntensity={.3} roughness={.35} /></mesh><group ref={top}>{value && <Label text={value} size={.32} width={2} color={lit ? WARM : "#fff"} at={[0, 0, w / 2]} />}</group>{name !== value && <Label text={name} at={[0, -2.45, w / 2]} size={.26} width={Math.max(1.2, w * 1.5)} color="#c9d4fb" />}</group>;
}
/** Curves on axes. fx: expressions in x. Steps: upto (curves shown), pt, tan, area. */
function Plot({ s, past, cur }: Props) {
  const [x0, x1] = s.x as number[], [y0, y1] = s.y as number[], fns = useMemo(() => (s.fx as string[]).map(e => new Function("x", `const {sin,cos,exp,log,sqrt,abs,PI,pow,floor}=Math;return ${e}`) as (x: number) => number), [s]), X = (x: number) => -4.4 + (x - x0) / (x1 - x0) * 8.8, Y = (y: number) => -2.2 + (y - y0) / (y1 - y0) * 4.4, shown = latest(past, "upto", 1), pt = cur.pt as number | undefined, tan = cur.tan as number | undefined, area = latest<number[] | null>(past, "area", null), tones = [WARM, GOOD, BAD, PALE], names = s.names as string[] | undefined, ax = Math.min(Math.max(0, y0), y1), ay = Math.min(Math.max(0, x0), x1), slope = (x: number) => (fns[0](x + .001) - fns[0](x - .001)) / .002;
  const inside = (y: number) => y >= y0 - .02 * (y1 - y0) && y <= y1 + .02 * (y1 - y0);
  return <group rotation={[0, -.12, 0]}><Pipe a={[X(x0) - .1, Y(ax), 0]} b={[X(x1) + .3, Y(ax), 0]} /><Pipe a={[X(ay), Y(y0) - .1, 0]} b={[X(ay), Y(y1) + .3, 0]} /><Label text={(s.xn as string) || "x"} at={[X(x1) + .2, Y(ax) - .35, 0]} size={.28} color="#c9d4fb" width={3} /><Label text={(s.yn as string) || "y"} at={[X(ay) + .1, Y(y1) + .55, 0]} size={.28} color="#c9d4fb" width={3} />
    {(s.ticks as number[] || []).map(t => <Label key={t} text={String(t)} at={[X(t), Y(ax) - .3, 0]} size={.24} color="#aebcf2" />)}
    {area && <Area f={fns[0]} a={area[0]} b={area[1]} X={X} Y={Y} base={ax} n={(cur.bars as number) || 0} />}
    {fns.slice(0, shown).map((f, i) => <Curve key={i} pts={Array.from({ length: 121 }, (_, j) => x0 + (x1 - x0) * j / 120).filter(x => inside(f(x))).map(x => [X(x), Y(f(x)), .08] as P3)} color={tones[i]} />)}
    {names?.slice(0, shown).map((n, i) => <Label key={n} text={n} at={[-3.3, 2.65 - i * .38, .3]} left size={.29} color={tones[i]} width={5} />)}
    {pt !== undefined && <mesh position={[X(pt), Y(fns[(cur.of as number) || 0](pt)), .2]}><sphereGeometry args={[.17, 20, 14]} /><meshStandardMaterial color="#fff" emissive={WARM} emissiveIntensity={.8} /></mesh>}
    {tan !== undefined && (() => { const m = slope(tan), k = Math.min((x1 - x0) * .2, (y1 - y0) * .26 / Math.max(.001, Math.abs(m))), f = fns[0](tan); return <Pipe a={[X(tan - k), Y(f - m * k), .15]} b={[X(tan + k), Y(f + m * k), .15]} on arrow={false} />; })()}</group>;
}
function Curve({ pts, color }: { pts: P3[]; color: string }) {
  const key = JSON.stringify(pts), geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3((JSON.parse(key) as P3[]).map(p => new THREE.Vector3(...p))), 240, .055, 8), [key]), grown = useRef(0), total = geo.index!.count; useEffect(() => () => geo.dispose(), [geo]);
  useFrame((_, d) => { grown.current = Math.min(1, grown.current + d * .7); geo.setDrawRange(0, Math.floor(total * grown.current / 3) * 3); });
  return <mesh geometry={geo}><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.6} /></mesh>;
}
function Area({ f, a, b, X, Y, base, n }: { f: (x: number) => number; a: number; b: number; X: (x: number) => number; Y: (y: number) => number; base: number; n: number }) {
  const c = n || 60, w = (b - a) / c; return <>{Array.from({ length: c }, (_, i) => { const x = a + w * (i + .5), h = Y(f(x)) - Y(base); return Math.abs(h) < .005 ? null : <mesh key={i} position={[X(x), Y(base) + h / 2, 0]}><boxGeometry args={[(X(a + w) - X(a)) * (n ? .92 : 1), Math.abs(h), n ? .4 : .05]} /><meshStandardMaterial color={INK} emissive={INK} emissiveIntensity={.35} transparent opacity={n ? 1 : .65} /></mesh>; })}</>;
}
/** Rows and columns: matrices, truth tables, pages. Steps: hi ("r,c", "r*" for a row, "*c" for a column), set, rows. */
function Grid({ s, past, cur }: Props) {
  const rows = s.rows as (string | number)[][], hi = list(cur.hi), set = merged(past, "set"), R = rows.length, Cn = Math.max(...rows.map(r => r.length)), w = Math.min((s.cw as number) || 1.7, 10.4 / Cn - .08), h = Math.min(.86, 5 / R - .08), show = latest(past, "rows", R), head = s.head !== false;
  return <>{rows.flatMap((r, i) => r.map((v, j) => { const top = head && i === 0; return <Block key={i + "," + j} at={[(j - (Cn - 1) / 2) * (w + .08), ((R - 1) / 2 - i) * (h + .08), 0]} size={[w, h, .4]} text={String(set[`${i},${j}`] ?? v)} tone={top ? "#3a55b8" : "deep"} lit={hi.includes(`${i},${j}`) || hi.includes(i + "*") || hi.includes("*" + j)} show={i < show} delay={(i + j) * .035} textSize={Math.min(.32, h * .48)} />; }))}</>;
}
/** Work along time: CPU schedules, project plans, pipelines. items: [label, start, length, lane]. Steps: upto, hi. */
function Time({ s, past, cur }: Props) {
  const items = s.items as [string, number, number, number?][], end = Math.max(...items.map(i => i[1] + i[2])), lanes = (s.lanes as string[]) || [""], left = lanes[0] ? 1.7 : 0, k = (10 - left) / end, h = Math.min(1.3, 4 / lanes.length), upTo = latest(past, "upto", items.length), hi = list(cur.hi), names = [...new Set(items.map(i => i[0]))], tones = ["#2a4aa6", "#7a4fd0", "#178a72", "#b8543f", "#2583b5", "#8a7a1f"], ticks = [...new Set(items.flatMap(i => [i[1], i[1] + i[2]]))], y = (l = 0) => ((lanes.length - 1) / 2 - l) * (h + .15) + .3, low = y(lanes.length - 1) - h / 2 - .35;
  return <>{lanes.map((l, i) => l && <Label key={l} text={l} at={[-5 + left / 2, y(i), .2]} size={.3} color={WARM} width={left} />)}{items.map(([n, a, b, l], i) => <Block key={i} at={[-5 + left + (a + b / 2) * k, y(l), 0]} size={[b * k - .05, h, .8]} text={n} tone={tones[names.indexOf(n) % 6]} lit={hi.includes(String(i))} show={i < upTo} textSize={.32} />)}{s.ticks !== false && ticks.map(t => <Label key={t} text={String(t)} at={[-5 + left + t * k, low, .2]} size={.27} color="#aebcf2" />)}</>;
}
/** One large thing to remember. big, small, and an optional tone. Steps can change them. */
function Big({ s, past }: Props) {
  const big = latest(past, "big", s.big as string), small = latest(past, "small", (s.small as string) || ""), g = useRef<THREE.Group>(null); useFrame((st, d) => { if (g.current) { g.current.rotation.x += d * .25; g.current.rotation.y += d * .35; } });
  return <><group ref={g} position={[0, .3, -3]}><mesh><torusKnotGeometry args={[2.6, .1, 160, 8, 2, 3]} /><meshStandardMaterial color="#1e3190" emissive="#1e3190" emissiveIntensity={.12} /></mesh></group><Label key={big} text={big} at={[0, .45, .6]} size={.95} width={10} fit={2.4} color="#fff" /><Label key={small} text={small} at={[0, -1.35, .6]} size={.42} width={9.4} fit={1.5} color={WARM} /></>;
}
/** A picture standing in the room, with name tags. tags: "text~x~y" from -1 to 1. Each step shows one more tag. */
function Picture({ s, step, pic }: Props & { pic: string }) {
  const tex = useMemo(() => { const t = new THREE.TextureLoader().load((s.src as string) || pic); t.colorSpace = THREE.SRGBColorSpace; return t; }, [s.src, pic]), g = useRef<THREE.Group>(null), tags = (s.tags as string[] || []).map(t => t.split("~")); useEffect(() => () => tex.dispose(), [tex]);
  useFrame((st, d) => { if (!g.current) return; const t = st.clock.elapsedTime; g.current.rotation.y = Math.sin(t * .3) * .13; g.current.rotation.x = Math.sin(t * .23) * .05; g.current.scale.setScalar(g.current.scale.x + (1 - g.current.scale.x) * ease(d, 3)); });
  return <group ref={g} scale={.6} position={[0, 0, -.4]}><mesh position={[0, 0, -.12]} geometry={box(9.3, 5.3, .2, .16)}><meshStandardMaterial color={INK} emissive={INK} emissiveIntensity={.4} /></mesh><mesh><planeGeometry args={[9.1, 5.1]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>{tags.map(([t, x, y], i) => <Block key={t} at={[Number(x) * 4.2, Number(y) * 2.2, .6]} size={[Math.min(4, .7 + t.length * .17), .62, .22]} text={t} tone="warm" lit={i === step} show={i <= step} textSize={.29} />)}</group>;
}
const KINDS: Record<string, (p: Props & { pic: string }) => React.ReactNode> = { row: Row, graph: Graph, stack: Stack, code: Code, cards: Cards, bars: Bars, plot: Plot, grid: Grid, time: Time, big: Big, pic: Picture };

function Room() {
  const pts = useMemo(() => { const a = new Float32Array(420); for (let i = 0; i < 140; i++) { const r = (k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); }; a.set([(r(1) - .5) * 26, (r(2) - .5) * 14, -3 - r(3) * 9], i * 3); } return a; }, []), g = useRef<THREE.Points>(null), { calm } = useContext(Clock);
  useFrame((s, d) => { if (g.current && !calm) g.current.rotation.z += d * .008; if (!calm) { s.camera.position.x = Math.sin(s.clock.elapsedTime * .17) * .55; s.camera.position.y = .35 + Math.sin(s.clock.elapsedTime * .13) * .25; } s.camera.lookAt(0, 0, 0); });
  return <><color attach="background" args={["#0a1230"]} /><fog attach="fog" args={["#0a1230", 13, 26]} /><hemisphereLight args={["#dfe8ff", "#2a3a7a", 2.3]} /><directionalLight position={[-6, 6, 8]} intensity={2.3} color="#d3e0ff" /><pointLight position={[7, 2, 5]} intensity={55} color={WARM} /><points ref={g}><bufferGeometry><bufferAttribute attach="attributes-position" args={[pts, 3]} /></bufferGeometry><pointsMaterial size={.055} color="#8ea6ff" transparent opacity={.75} /></points><gridHelper args={[40, 40, "#2a3f94", "#182556"]} position={[0, -3.4, -6]} /></>;
}
/** Keeps the whole scene in view on wide and tall screens. */
function Fit() { const { camera, size, invalidate } = useThree(); useEffect(() => { const c = camera as THREE.PerspectiveCamera, a = size.width / size.height; c.position.z = Math.max(9.6, 16.4 / a); c.updateProjectionMatrix(); invalidate(); }, [camera, size, invalidate]); return null; }

/** Lowers the sharpness on slow phones until the movement is smooth again. */
function Pace() {
  const setDpr = useThree(s => s.setDpr), get = useThree(s => s.get), n = useRef({ frames: 0, time: 0, level: 0 });
  useEffect(() => { if ((window as any).qa) (window as any).lessonStage = get; /* only the local checking page sets this */ }, [get]);
  useFrame((_, d) => { if (d > .25) return; /* the tab was in the background */ const x = n.current; x.frames++; x.time += d; if (x.time < 2) return; const fps = x.frames / x.time; x.frames = 0; x.time = 0; if (fps < 26 && x.level < 3) { x.level++; setDpr([1, .75, .55][x.level - 1]); } });
  return null;
}
function StageView({ scene, index, step, now, pic, calm }: { scene: Scene; index: number; step: number; now: React.RefObject<Now>; pic: string; calm: boolean }) {
  useEffect(() => { preloadFont({ font: HEAD, characters: "" }, () => {}); }, []);
  const Kind = KINDS[scene.k], steps = scene.steps || [], past = steps.slice(0, step + 1), ctx = useMemo(() => ({ now, calm }), [now, calm]);
  return <Canvas dpr={[1, 1.75]} camera={{ fov: 40, position: [0, .35, 9.6] }} gl={{ antialias: true, powerPreference: "high-performance" }}><Clock.Provider value={ctx}><Fit /><Pace /><Room /><group key={index} position={[0, .3, 0]} scale={.9}><Kind s={scene} step={step} past={past} cur={steps[step] || {}} pic={pic} /></group></Clock.Provider></Canvas>;
}

export default memo(StageView);
