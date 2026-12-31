"use client";
import { useEffect, useState } from "react";
import { api, message } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Do, Field, Form, Text } from "./ui";

export type Mine = { provider: string; name: string; tail: string; model: string; models: string[] };
type Provider = { id: string; name: string; free: boolean; site: string; note?: string };

/** Lets a person connect their own AI service, so the tutor uses their free limit and not the site's. */
export function AiKey({ mine, setMine, siteAi, startOpen, quiet }: { mine: Mine | null; setMine: (m: Mine | null) => void; siteAi: boolean; startOpen: boolean; quiet?: boolean }) {
  const { toast } = useSession(), [list, setList] = useState<Provider[] | null>(null), [open, setOpen] = useState(false), [pick, setPick] = useState(""), [failed, setFailed] = useState("");
  useEffect(() => { let off = false; api<{ providers: Provider[]; mine: Mine | null }>("/ai/key").then(d => { if (off) return; setList(d.providers.filter(x => x.id !== "google")); setMine(d.mine); setOpen(startOpen && !d.mine && !siteAi); }, e => { if (!off) setFailed(message(e)); }); return () => { off = true; }; }, [setMine, siteAi, startOpen]);
  if (failed) return <p role="alert" className="mb-4 font-bold text-[#b3233f]">{failed}</p>;
  if (!list) return null;
  const p = list.find(x => x.id === pick), others = list.filter(x => !x.free);
  const option = (x: Provider) => <label key={x.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] px-4 py-3 ${pick === x.id ? "border-ink bg-[#e8edf8]" : "border-rule bg-white hover:border-ink"}`}>
    <input type="radio" name="ai-service" className="mt-1.5" checked={pick === x.id} onChange={() => setPick(x.id)} /><span><span className="block font-bold text-ink">{x.name}</span>{x.note && <span className="block text-[.9375rem] text-soft">{x.note}</span>}</span></label>;
  if (!open && !mine && !siteAi && !quiet && !startOpen) return null;
  if (!open && quiet) return <p className="text-[.9375rem] text-soft">{mine ? `Your own AI: ${mine.name}.` : siteAi ? "Shared AI, with a small limit." : "The AI is not connected yet."} <button className="link" onClick={() => { if (mine) setPick(mine.provider); setOpen(true); }}>{mine ? "Change" : "Connect my own free AI"}</button></p>;
  if (!open) return <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-l-4 border-marker bg-white px-4 py-3">
    {mine ? <><p>Using your own <b>{mine.name}</b> key, ending in {mine.tail}.</p><button className="link" onClick={() => { setPick(mine.provider); setOpen(true); }}>Change</button></>
      : <><p>{siteAi ? "You are using the site’s shared AI. Connect your own free key for a bigger limit." : "The tutor answers from the course notes. Connect your own free AI key to get full answers."}</p><button className="btn btn-small" onClick={() => setOpen(true)}>Connect free AI</button></>}
  </div>;
  return <section aria-label="Connect your own AI" className={quiet ? "sheet mb-4 p-4 [&_.grid]:!grid-cols-1" : "sheet mb-6 p-5"}>
    <div className="flex items-start justify-between gap-4"><h2>{mine ? "Your AI" : "Connect your own free AI"}</h2><button className="link" onClick={() => setOpen(false)}>{mine ? "Close" : "Not now"}</button></div>
    {mine ? <div className="mt-3 grid gap-4 border-b border-rule pb-5"><p>Connected to <b>{mine.name}</b>, key ending in {mine.tail}. Your questions use your own limit.</p>
      <Field label="Model" hint="If one model reaches its limit, choose another.">{id => <select id={id} className="input" value={mine.model} onChange={async e => { try { setMine((await api<{ mine: Mine }>("/ai/key", { method: "PATCH", body: { model: e.target.value } })).mine); toast("Model changed"); } catch (x) { toast(message(x), true); } }}>{mine.models.map(m => <option key={m}>{m}</option>)}</select>}</Field>
      <div><Do className="btn btn-red btn-small" ask="Remove your key from this site?" run={async () => { await api("/ai/key", { method: "DELETE" }); setMine(null); setPick(""); toast("Your key was removed"); }}>Remove my key</Do></div></div>
      : <p className="mt-2 max-w-[65ch]">Choose a service, get a free key, and paste it here. It takes about two minutes. The tutor then uses your own free limit.</p>}
    <fieldset className="mt-5"><legend className="mb-2 font-bold">{mine ? "Connect a different service or key" : "Free, no bank card needed"}</legend><div className="grid gap-2 sm:grid-cols-3">{list.filter(x => x.free).map(option)}</div>
      <details className="mt-3" open={others.some(x => x.id === pick) || undefined}><summary className="font-bold text-ink">Other services, which usually need payment</summary><div className="mt-3 grid gap-2 sm:grid-cols-3">{others.map(option)}</div></details></fieldset>
    {p && <Form key={p.id} className="mt-6" button="Save my key" busy="Checking the key…" run={async v => { setMine((await api<{ mine: Mine }>("/ai/key", { method: "PUT", body: { provider: p.id, key: v.key } })).mine); setOpen(false); toast(p.name + " is connected"); }}>
      <ol className="grid list-decimal gap-2 pl-5"><li>Open <a className="link font-bold" href={p.site} target="_blank" rel="noopener noreferrer">{p.name} to get your key</a> and log in there.</li><li>Create an API key and copy it.</li><li>Come back here, paste it and save.</li></ol>
      <Text label={`Your ${p.name} key`} name="key" type="password" autoComplete="off" spellCheck={false} required minLength={10} maxLength={400} hint="Stored encrypted and used only for your questions. Do not share this key with anyone." />
      <p className="text-[.9375rem] text-soft">{p.free ? `${p.name} decides the free limit and may change it. Free plans may use your questions to improve the service, so leave private things out.` : `${p.name} may charge your account for each question.`}{p.id === "google" && " Google asks API users to be 18 or older."}</p>
    </Form>}
  </section>;
}
