"use client";
import { useState } from "react";
import { useApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import { isMine, subjectName, trackOfSubject } from "@/lib/study";
import type { Subject, TopicRow } from "@/lib/types";
import { Field } from "./ui";

const WEAK = "weak";
/** Remembers which subject and chapter somebody wants. It starts with a subject of the person's own class; a link can ask for another one. */
export function usePick(start: { subject?: string | null; topic?: string | null } = {}) {
  const { user } = useSession(), list = useApi<{ subjects: Subject[] }>("/subjects"), [subject, setSubject] = useState(start.subject || start.topic?.split(".")[0] || ""), [topic, setTopic] = useState(start.topic || "");
  const own = list.data?.subjects || [], chosen = subject || own.find(s => isMine(s, user))?._id || own[0]?._id || "", weak = chosen === WEAK, detail = useApi<{ topics: TopicRow[] }>(chosen && !weak ? "/subjects/" + encodeURIComponent(chosen) : null);
  const options = own.map(s => ({ id: s._id, name: s.name })); if (chosen && !weak && !own.some(s => s._id === chosen)) options.unshift({ id: chosen, name: subjectName(chosen) });
  return { data: list.data, error: list.error, loading: list.loading, reload: list.reload, options, chosen, weak, topic, topics: detail.data?.topics || [], school: !weak && trackOfSubject(chosen) !== "uni",
    setSubject: (s: string) => { setSubject(s); setTopic(""); }, setTopic, body: weak ? { weak: true } : topic ? { topicId: topic } : { subjectId: chosen } };
}
export type Pick = ReturnType<typeof usePick>;
export function PickFields({ pick: p, weak, whole = "The whole subject" }: { pick: Pick; weak?: boolean; whole?: string }) {
  return <><Field label="Subject">{id => <select id={id} className="input" value={p.chosen} onChange={e => p.setSubject(e.target.value)}>{weak && <option value={WEAK}>My weak topics (chosen for you)</option>}{p.options.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}</Field>
    <Field label={p.school ? "Chapter" : "Topic"}>{id => <select id={id} className="input" disabled={p.weak} value={p.topic} onChange={e => p.setTopic(e.target.value)}><option value="">{whole}</option>{p.topics.map(t => <option key={t._id} value={t._id}>{t.number ? `${t.number}. ` : ""}{t.title}</option>)}</select>}</Field></>;
}
