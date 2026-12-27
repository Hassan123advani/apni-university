import data from "@/data/boards.json";
import catalog from "@/data/catalog.json";
import tracks from "@/data/tracks.json";

// Where somebody studies: university, or a class with a board. A "track" is the address of one class: "uni", "sindh-9", "cambridge-12".
export type Family = "sindh" | "akueb" | "punjab" | "federal" | "kp" | "balochistan" | "cambridge";
export type Board = { id: string; name: string; short: string; area: string; family: Family; classes: number[]; site: string };
export type Place = { level?: string; grade?: number | null; board?: string | null; family?: string | null; group?: string | null; semester?: number; university?: string };
export const BOARDS = data.boards as Board[], GROUPS = data.groups as Record<string, string>, FAMILIES = data.families as Record<Family, { name: string; books: string; site: string; note: string }>;
export const TRACKS = tracks as unknown as Record<string, [key: string, chapters: number][]>;
export const FAMILY_IDS = Object.keys(FAMILIES) as Family[];
/** The provinces that print their own books for the classes below 9. */
export const BOOK_FAMILIES: Family[] = ["sindh", "punjab", "balochistan"];

export const KEY_NAMES: Record<string, string> = { physics: "Physics", chemistry: "Chemistry", biology: "Biology", math: "Mathematics", computer: "Computer Science", english: "English", pakstudies: "Pakistan Studies", "general-science": "General Science", accounting: "Principles of Accounting", economics: "Economics", commerce: "Principles of Commerce", "business-math": "Business Mathematics" };
const GROUP_KEYS: Record<string, string[]> = { bio: ["physics", "chemistry", "biology", "math"], computer: ["physics", "chemistry", "computer", "math"], arts: ["general-science", "math", "computer"], medical: ["physics", "chemistry", "biology"], engineering: ["physics", "chemistry", "math"], ics: ["computer", "math", "physics"], commerce: ["accounting", "commerce", "economics", "business-math"], humanities: ["economics", "computer"] };
export const groupsOf = (grade: number) => grade > 10 ? ["medical", "engineering", "ics", "commerce", "humanities"] : grade > 8 ? ["bio", "computer", "arts"] : [];
export const inGroup = (key: string, group?: string | null) => !group || !GROUP_KEYS[group] || GROUP_KEYS[group].includes(key) || key === "english" || key === "pakstudies";
export const className = (family: string, grade: number) => family === "cambridge" ? grade > 10 ? "AS and A Level" : "O Level and IGCSE" : `Class ${grade}`;

export const trackOf = (u?: Place | null) => u?.family && u.grade ? `${u.family}-${u.grade}` : "uni";
export function readTrack(track: string) { const m = /^([a-z]+)-(\d{1,2})$/.exec(track), family = m?.[1] as Family; return m && FAMILIES[family] && +m[2] >= 1 && +m[2] <= 12 ? { family, grade: +m[2] } : null; }
/** "Class 9, Sindh Board" */
export function trackName(track: string) { const t = readTrack(track); return t ? t.family === "cambridge" ? `Cambridge ${className(t.family, t.grade)}` : `Class ${t.grade}, ${FAMILIES[t.family].name}` : "University (BSCS)"; }
const SEMESTERS = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth"];
/** One short line for lists: "Class 9, Karachi Board (Matric)" or "Third semester". */
export function studyName(u: Place) {
  if (!u.grade) return u.semester ? `${SEMESTERS[u.semester - 1] || ""} semester`.trim() : "";
  const board = BOARDS.find(b => b.id === u.board)?.short || FAMILIES[u.family as Family]?.name;
  return u.family === "cambridge" ? className("cambridge", u.grade) : [`Class ${u.grade}`, board].filter(Boolean).join(", ");
}
/** The page that shows a person their own subjects. */
export const homeOf = (track: string) => track === "uni" ? "/subjects" : "/classes/" + track;
/** Class 1 to 8 have no chat, mentors and live sessions. The server decides, this only hides the menu. */
export const isChild = (u?: Place | null) => !!u?.grade && u.grade < 9;
export const isPupil = (u?: Place | null) => !!u?.grade && u.grade < 11;
/** The subjects a person studies now: those of the semester, or those of the group. */
export const isMine = (s: { semester: number; key?: string }, u?: Place | null) => u?.grade ? inGroup(s.key || "", u.group) : s.semester === u?.semester;
const SUBJECT = /^([a-z]+-\d{1,2})-([a-z-]+)$/;
export const trackOfSubject = (id: string) => SUBJECT.exec(id)?.[1] || "uni";
/** "Operating Systems", or "Physics, Class 9, Sindh Board". */
export function subjectName(id: string) { const m = SUBJECT.exec(id); return m && KEY_NAMES[m[2]] ? `${KEY_NAMES[m[2]]}, ${trackName(m[1])}` : catalog.find(s => s.id === id)?.name || id; }
