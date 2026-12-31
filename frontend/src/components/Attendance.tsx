"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { api, message, useApi } from "@/lib/api";
import { csv, type Klass } from "@/lib/classroom";
import { Empty, Loading, Problem } from "./ui";

const labels = { present: "Present", late: "Late", absent: "Absent", excused: "Excused" };
type Status = keyof typeof labels;
type Student = { userId: string; roll: string; name: string; status: Status | "" };
type Register = { roster?: Student[]; days?: {day: string; status: Status}[] };

export function Attendance({ k }: { k: Klass }) {
  const [day, setDay] = useState(() => new Date(Date.now() - new Date().getTimezoneOffset()*60000).toISOString().slice(0,10));
  const path = "/classroom/" + k.id + "/attendance";
  const [dirty, setDirty] = useState(false);
  const { data, loading, error, reload } = useApi<Register>(day ? path + "?date=" + day : null);
  return <section>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2>{k.own ? "Class attendance" : "My attendance"}</h2>
      <input className="input !w-auto" aria-label={k.own ? "Attendance date" : "Attendance month"} type={k.own ? "date" : "month"}
        value={k.own ? day : day.slice(0,7)} onChange={e => {
          if (!e.target.value || (dirty && !confirm("Discard unsaved attendance changes?"))) return;
          setDirty(false); setDay(e.target.value + (k.own ? "" : "-01"));
        }} />
    </div>
    {loading ? <Loading/> : error ? <Problem error={error} retry={reload}/> :
      k.own && data?.roster ? <RegisterForm key={day} path={path} date={day} roster={data.roster} locked={k.archived} dirty={setDirty} reload={reload}/> :
      !data?.days?.length ? <Empty>No attendance recorded this month.</Empty> :
        <div className="sheet p-5"><p className="mb-4 text-soft">{data.days.filter(d => d.status === "present" || d.status === "late").length} days attended, including late arrivals · {data.days.length} recorded</p>
        {data.days.map(d => <div key={d.day} className="flex justify-between border-t border-rule py-3"><time>{d.day}</time><strong>{labels[d.status]}</strong></div>)}</div>}
  </section>;
}

function RegisterForm({path,date,roster,locked,dirty,reload}: {path:string; date:string; roster:Student[]; locked:boolean; dirty:(value:boolean)=>void; reload:()=>Promise<void>}) {
  const [edits,setEdits] = useState<Record<string,Student["status"]>>({});
  const [busy,setBusy]=useState(false), [info,setInfo]=useState("");
  if (!roster.length) return <Empty>Invite students to record attendance.</Empty>;
  const rows=roster.map(s=>({...s,status:edits[s.userId] ?? s.status}));
  function update(next:typeof edits) { setEdits(next); dirty(true); setInfo(""); }
  async function save() {
    setBusy(true);setInfo("");
    try {
      await api(path,{method:"PUT",body:{date, rows:rows.filter(r=>Object.hasOwn(edits,r.userId)).map(({userId,status})=>({userId,status}))}});
      await reload(); setEdits({});dirty(false);setInfo("Attendance saved");
    } catch(e){setInfo(message(e));} finally {setBusy(false);}
  }
  function download(){
    const text=csv([["Date","Roll","Name","Status"],...rows.map(r=>[date,r.roll,r.name,r.status ? labels[r.status] : "Unmarked"])]);
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/csv;charset=utf-8"}));
    a.download="Attendance-"+date+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }
  return <div className="sheet overflow-hidden">
    <div className="flex flex-wrap items-center gap-4 bg-desk p-4">
      <strong className="mr-auto">{rows.filter(s=>s.status).length} of {rows.length} marked</strong>
      {!locked && <button className="link" disabled={busy} onClick={()=>update(Object.fromEntries(rows.map(s=>[s.userId,s.status || "present"])))}>Mark remaining present</button>}
      <button onClick={download} className="link inline-flex items-center gap-1"><Download size={16}/>CSV</button>
    </div>
    {rows.map(s=><label key={s.userId} className="flex flex-wrap items-center justify-between gap-2 border-t border-rule px-4 py-3">
      <span className="font-bold">{s.roll ? s.roll + " · " : ""}{s.name}</span>
      <select className="input !w-auto" disabled={locked || busy} value={s.status} onChange={e=>update({...edits,[s.userId]:e.target.value as Student["status"]})}>
        <option value="">Unmarked</option>{Object.entries(labels).map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select></label>)}
    {!locked && <div className="flex flex-wrap items-center gap-3 border-t border-rule p-4"><button className="btn" disabled={busy || !Object.keys(edits).length} onClick={save}>{busy ? "Saving…" : "Save attendance"}</button><p role="status">{info}</p></div>}
  </div>;
}
