"use client";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Link2, Download, Eraser, Minus, PenLine, Redo2, Square, Trash2, Type, Undo2 } from "lucide-react";
import Link from "next/link";
import { readPrivate, savePrivate } from "@/lib/drive";
import { useSession } from "@/lib/session";

type Point = [number, number];
type Tool = "pen" | "line" | "box" | "text" | "erase";
type Mark = { tool: Tool; color: string; size: number; points: Point[]; label?: string };
type Paper = "plain" | "grid" | "lines";
const tools = [["pen","Pen",PenLine],["line","Line",Minus],["box","Box",Square],["text","Text",Type],["erase","Eraser",Eraser]] as const;
const colors = [["Navy","#112344"],["Blue","#2159db"],["Green","#04765d"],["Red","#bd3153"],["Purple","#7640be"]] as const;
const W=1280, H=760;

type Snapshot = { marks: Mark[]; paper: Paper };
function valid(value: unknown): value is Snapshot {
  const data=value as Snapshot;
  let n=0;
  return ["grid","plain","lines"].includes(data?.paper) && Array.isArray(data.marks) && data.marks.length<=5000 &&
    data.marks.every(m => m && tools.some(([name])=>m.tool===name) && colors.some(([,hex])=>m.color===hex) &&
      Number.isFinite(m.size) && m.size>0 && m.size<=100 && (m.tool!=="text" || (typeof m.label==="string" && m.label.length<=90)) &&
      Array.isArray(m.points) && m.points.length>0 && (n+=m.points.length)<=125000 &&
      m.points.every(p=>Array.isArray(p) && p.length===2 && p.every(x=>Number.isInteger(x) && Math.abs(x)<100000)));
}
async function encodeBoard(data:Snapshot){
  if(!valid(data))throw Error();
  const s=new Blob([JSON.stringify(data)]).stream().pipeThrough(new CompressionStream("gzip"));
  const bytes=new Uint8Array(await new Response(s).arrayBuffer());
  if(bytes.length>45000)throw Error();
  return btoa(Array.from(bytes,x=>String.fromCharCode(x)).join("")).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
}
async function decodeBoard(code:string){
  if(code.length>60000 || !/^[\w-]+$/.test(code))throw Error();
  const bytes=Uint8Array.from(atob(code.replaceAll("-","+").replaceAll("_","/")),s=>s.charCodeAt(0));
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  let size=0;
  const parts:BlobPart[]=[];
  for(;;){
    const {value,done}=await reader.read();if(done)break;
    size+=value.length;if(size>2200000){await reader.cancel();throw Error();}
    parts.push(value.slice().buffer);
  }
  const data=JSON.parse(await new Blob(parts).text());
  if(!valid(data))throw Error();
  return data;
}

function render(board: HTMLCanvasElement, marks: Mark[], paper: Paper) {
  const ctx = board.getContext("2d")!;
  ctx.clearRect(0,0,W,H);
  ctx.lineJoin = ctx.lineCap = "round";
  for (const m of marks) {
    const [x,y] = m.points[0], [toX,toY] = m.points.at(-1)!;
    ctx.globalCompositeOperation = m.tool === "erase" ? "destination-out" : "source-over";
    ctx.strokeStyle = ctx.fillStyle = m.color;
    ctx.lineWidth = m.size;
    ctx.beginPath();
    if (m.tool === "text") {
      ctx.font = "bold " + (22 + 2*m.size) + "px sans-serif";
      ctx.fillText(m.label || "", x, y, Math.max(1, W-x));
    } else if (m.tool === "box") ctx.strokeRect(x,y,toX-x,toY-y);
    else {
      ctx.moveTo(x,y);
      if (m.points.length === 1) ctx.lineTo(x+.1,y);
      else for (let j=1;j<m.points.length;j++) ctx.lineTo(...m.points[j]);
      ctx.stroke();
    }
  }
  // Put the paper behind the ink so the eraser preserves every grid line.
  ctx.globalCompositeOperation = "destination-over";
  ctx.strokeStyle = "#dbe4f6"; ctx.lineWidth = 1; ctx.beginPath();
  if (paper !== "plain") for (let y=40;y<H;y+=40) { ctx.moveTo(0,y); ctx.lineTo(W,y); }
  if (paper === "grid") for (let x=40;x<W;x+=40) { ctx.moveTo(x,0); ctx.lineTo(x,H); }
  ctx.stroke(); ctx.fillStyle = "white"; ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation = "source-over";
}

export function Whiteboard() {
  const {user,ready}=useSession();
  const [shared,setShared]=useState<string|null>(null);
  useEffect(()=>{
    const check=()=>setShared(location.hash.startsWith("#board=")?location.hash.slice(7):"");
    check(); window.addEventListener("hashchange",check);
    return ()=>window.removeEventListener("hashchange",check);
  },[]);
  if (!ready || shared===null) return <p role="status">Opening whiteboard…</p>;
  return <Board key={(user?.id || "guest")+":"+shared} owner={user?.id || "guest"} shared={shared} storage={"taleem-board-" + (user?.id || "guest")} />;
}

function Board({storage,owner,shared}: {storage:string;owner:string;shared:string}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const draft=useRef<{id:number; mark:Mark} | null>(null);
  const [tool,setTool]=useState<Tool>("pen"), [color,ink]=useState<string>(colors[1][1]), [size,setSize]=useState(4), [label,setLabel]=useState("");
  const [marks,setMarks]=useState<Mark[]>([]), [redo,setRedo]=useState<Mark[]>([]);
  const [paper,setPaper]=useState<Paper>("grid"), [loaded,load]=useState(false), [saved,save]=useState(true);
  const [confirm,ask]=useState(false);
  const [share,setShare] = useState(""), [notice,tell]=useState("");
  const last=useRef(""), changed=useRef(false);
  useEffect(()=>{
    let live=true;
    const apply=(data:Snapshot)=>{last.current=JSON.stringify(data);setMarks(data.marks);setPaper(data.paper);setRedo([]);};
    if(shared){
      void decodeBoard(shared).then(data=>{if(live){apply(data);load(true);}}).catch(()=>{if(live)tell("This shared link is incomplete or invalid. Ask for a new link.");});
      return ()=>{live=false;};
    }
    try {
      const old=JSON.parse(sessionStorage.getItem(storage)||"null");
      if(valid(old))apply(old);
    } catch{save(false);}
    if(!last.current)last.current=JSON.stringify({marks:[],paper:"grid"});
    load(true);
    return readPrivate(owner,"board",data=>{if(!changed.current && !draft.current && valid(data))apply(data);});
  },[storage,shared,owner]);
  useEffect(()=>{
    if(!loaded)return;
    if(canvas.current)render(canvas.current,marks,paper);
    const data={marks,paper}, serialized=JSON.stringify(data);
    if(serialized!==last.current){
      changed.current=true;last.current=serialized;setShare("");tell("");
      if(!shared)savePrivate(owner,"board",data);
    }
    if(!shared)try{sessionStorage.setItem(storage,serialized);save(true);}catch{save(false);}
  },[marks,paper,loaded,storage,shared,owner]);
  async function copyBoard(){
    const version=last.current;
    try{
      const url=location.origin+"/whiteboard#board="+await encodeBoard({marks,paper});
      if(version!==last.current)return;
      setShare(url);
      try{await navigator.clipboard.writeText(url);tell("Link copied. Anyone with this link can open a separate copy of the full drawing.");}
      catch{tell("Copy the link below. Anyone with it can open a copy.");}
    }catch{tell("Board too large for a link or browser compression unavailable. Save a PNG instead.");}
  }

  function point(e:PointerEvent<HTMLCanvasElement>):Point {
    const r=e.currentTarget.getBoundingClientRect();
    return [Math.round((e.clientX-r.left)*W/r.width),Math.round((e.clientY-r.top)*H/r.height)];
  }
  function start(e:PointerEvent<HTMLCanvasElement>) {
    if (!loaded || draft.current || e.button!==0 || (tool==="text" && !label.trim())) return;
    ask(false);
    const mark:Mark={tool,color,size:tool==="erase"?size*5+12:size,points:[point(e)],...(tool==="text" && {label:label.trim()})};
    draft.current={id:e.pointerId,mark};
    e.currentTarget.setPointerCapture(e.pointerId);
    render(e.currentTarget,[...marks,mark],paper);
  }
  function move(e:PointerEvent<HTMLCanvasElement>) {
    const gesture=draft.current;
    if (!gesture || gesture.id!==e.pointerId) return;
    const {mark}=gesture, p=point(e);
    if (mark.tool==="text") mark.points[0]=p;
    else if(mark.tool==="box" || mark.tool==="line") mark.points[1]=p;
    else mark.points.push(p);
    render(e.currentTarget,[...marks,mark],paper);
  }
  function stop(e:PointerEvent<HTMLCanvasElement>) {
    if (draft.current?.id!==e.pointerId) return;
    if (e.type==="pointerup") move(e);
    setMarks([...marks,draft.current.mark]); setRedo([]); draft.current=null;
  }
  function download() {
    const link=document.createElement("a");
    link.href=canvas.current!.toDataURL("image/png");
    link.download="Taleem-whiteboard.png"; link.click();
  }
  return <>
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div><h1>Whiteboard</h1><p className="mt-1 text-soft">Sketch a lesson or solve a problem. Save the image to attach it to your classwork.</p></div>
      <div className="flex flex-wrap gap-2"><button onClick={copyBoard} className="btn btn-line" disabled={!loaded || !marks.length}><Link2 size={18}/>Copy board link</button>
      <button onClick={download} className="btn" disabled={!loaded}><Download size={18} /> Save PNG</button></div>
    </header>
    {shared && <div className="sheet mb-3 p-4">Shared copy · Changes here do not affect the original or your own draft. <a className="link" href="/whiteboard">Open my board</a></div>}
    {notice && <p role="status" className="mb-3 font-bold text-ink">{notice}</p>}
    {share && <input className="input mb-3" aria-label="Whiteboard link" readOnly value={share} onFocus={e=>e.currentTarget.select()}/>}
    <div className="sheet">
      <div className="flex flex-wrap items-center gap-2 border-b border-rule p-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Drawing tools">
          {tools.map(([key,name,Icon])=><button key={key} aria-label={name} title={name} aria-pressed={tool===key} onClick={()=>setTool(key)}
            className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-3 font-bold ${tool===key?"bg-ink text-white":"hover:bg-desk"}`}>
            <Icon size={19} /><span className="max-sm:hidden">{name}</span>
          </button>)}
        </div>
        <div className="flex items-center gap-1 sm:ml-auto">
          <button title="Undo" aria-label="Undo" disabled={!marks.length} className="grid size-11 place-items-center rounded-lg hover:bg-desk disabled:opacity-30" onClick={()=>{setRedo([...redo,marks.at(-1)!]); setMarks(marks.slice(0,-1));}}><Undo2 size={19} /></button>
          <button title="Redo" aria-label="Redo" disabled={!redo.length} className="grid size-11 place-items-center rounded-lg hover:bg-desk disabled:opacity-30" onClick={()=>{setMarks([...marks,redo.at(-1)!]); setRedo(redo.slice(0,-1));}}><Redo2 size={19} /></button>
          <button aria-label="Clear board" title="Clear board" disabled={!marks.length} onClick={()=>ask(true)} className="grid size-11 place-items-center rounded-lg text-margin hover:bg-desk disabled:opacity-30"><Trash2 size={19} /></button>
        </div>
      </div>
      {confirm && <div role="alert" className="flex flex-wrap items-center gap-3 bg-orange-50 p-3"><strong>Clear all marks on this board?</strong><button className="btn btn-small" onClick={()=>{setMarks([]);setRedo([]);ask(false);}}>Clear all</button><button className="link" onClick={()=>ask(false)}>Cancel</button></div>}
      <div className="flex flex-wrap items-center gap-3 border-b border-rule bg-desk/60 px-3 py-2">
        <div className="flex" role="group" aria-label="Ink colour">{colors.map(([name,hex])=><button key={hex} aria-label={name} title={name} aria-pressed={color===hex} onClick={()=>{ink(hex);if(tool==="erase")setTool("pen");}} className="grid size-10 place-items-center"><span className={`size-6 rounded-full ${color===hex?"ring-2 ring-offset-2":""}`} style={{background:hex,color:hex}} /></button>)}</div>
        <label className="inline-flex items-center gap-2 text-sm font-bold">Size<input type="range" min="2" max="14" step="2" value={size} onChange={e=>setSize(+e.target.value)} className="w-24 accent-ink" /></label>
        <select aria-label="Board background" value={paper} className="input !w-auto sm:ml-auto" onChange={e=>setPaper(e.target.value as Paper)}><option value="grid">Grid</option><option value="lines">Lined</option><option value="plain">Plain</option></select>
      </div>
      {tool==="text" && <label className="block p-3 text-sm font-bold">Type a label, then tap where it should go<input className="input mt-1" value={label} onChange={e=>setLabel(e.target.value)} maxLength={90} /></label>}
      <canvas aria-label="Drawing surface" ref={canvas} width={W} height={H} onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} className="block w-full touch-none select-none bg-white cursor-crosshair">Use a touch screen, stylus or mouse to draw.</canvas>
    </div>
    <footer className="mt-3 flex flex-wrap justify-between gap-2 text-sm"><p role="status" className="text-soft">{shared?"Copy a new link to keep your edits.":saved?"Draft saved in this tab. Link sharing includes the drawing and its background.":"Storage unavailable. Save a PNG to keep your work."}</p><Link className="link" href="/classroom">Open Classroom</Link></footer>
  </>;
}
