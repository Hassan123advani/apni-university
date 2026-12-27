import { clock, when } from "./api";

export type ClassFile = { id: string; name: string; type: string; size: number; gone?: boolean };
/** Where the work of one learner stands. The server decides it, see stateOf in backend/src/routes/classroom.js. */
export type State = "todo" | "missing" | "in" | "late" | "again" | "open" | "marked";
export type Klass = { id: string; name: string; section: string; teacher: string; subjectId: string | null; members: number; archived: boolean; own: boolean; code?: string | null };
export type Tally = { handed: number; marked: number; toMark: number; asks: number };
export type Kind = "assignment" | "quiz" | "note";
export type Work = { _id: string; classId: string; kind: Kind; title: string; body?: string; link: string; topics: { id: string; title: string }[]; files: ClassFile[]; marks: number | null; dueAt: string | null; late: boolean; key?: string; count?: number; minutes?: number; strict?: boolean; createdAt: string; editedAt?: string };
export type Comment = { id: string; who: "teacher" | "student"; text: string; at: string };
export type Handin = { state: State; text: string; link: string; files: ClassFile[]; at: string | null; late: boolean; marks: number | null; markedAt: string | null; comments: Comment[]; quizId?: string; score?: number | null; total?: number | null; strikes?: number };
export type Todo = { id: string; classId: string; class: string; title: string; kind: Kind; dueAt: string | null; state: State; late: boolean };
export type Row = { id: string; name: string; roll: string; state: State; at: string | null; late: boolean; marks: number | null; asks: boolean; strikes: number; same: { id: string; name: string; percent: number } | null };

/** "today, 8:00 pm", "tomorrow, 8:00 pm" or "Fri, 2 Jan, 8:00 pm" */
export function due(d: string, now = new Date()) {
  const t = new Date(d), start = (x: Date) => +new Date(x.getFullYear(), x.getMonth(), x.getDate()), days = Math.round((start(t) - start(now)) / 864e5);
  return days === 0 ? `today, ${clock(t)}` : days === 1 ? `tomorrow, ${clock(t)}` : days === -1 ? `yesterday, ${clock(t)}` : when(t);
}
export const over = (w: { dueAt: string | null }) => !!w.dueAt && +new Date(w.dueAt) < Date.now();
export const dueLine = (w: { dueAt: string | null }) => !w.dueAt ? "No last day" : over(w) ? `The last day was ${due(w.dueAt)}` : `Due ${due(w.dueAt)}`;
/** What learners read about their own work, and what the teacher reads about it. */
export const STATES: Record<State, [mine: string, theirs: string, look: string]> = {
  todo: ["To do", "Not handed in yet", "bg-[#e2e8f6] text-ink"], missing: ["Missing", "Missing", "bg-[#fdeaf0] text-[#b3233f]"], in: ["Handed in", "To mark", "bg-[#e3f5ee] text-good"], late: ["Handed in late", "To mark, was late", "bg-[#fff1d9] text-[#7a4a00]"],
  again: ["Do it again", "Asked to change it", "bg-[#fff1d9] text-[#7a4a00]"], open: ["Started", "Started, not finished", "bg-[#fff1d9] text-[#7a4a00]"], marked: ["Marked", "Marked", "bg-[#e3f5ee] text-good"],
};
export const waits = (s: State) => s === "in" || s === "late";
/** "8.5 of 10", or "Checked" when the work has no marks. */
export const result = (marks: number | null, most: number | null) => marks === null || !most ? "Checked" : `${marks} of ${most}`;
export const size = (n: number) => n < 1e6 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
export const ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.mp3,.m4a,.ogg,.c,.cpp,.h,.cs,.java,.py,.js,.ts,.html,.css,.sql,.php,.go,.rs,.md,.csv,.json";
/** The mark book as a file for Excel. A name that starts like a formula must not run as one. */
export function csv(rows: (string | number | null)[][]) { return "\uFEFF" + rows.map(r => r.map(v => typeof v === "number" ? v : `"${String(v ?? "").replace(/^([=+\-@\t\r])/, "'$1").replaceAll('"', '""')}"`).join(",")).join("\r\n"); }
