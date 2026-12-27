// The study tools with AI, as the menu, the pages and the search engines see them. The work itself is in views/tools.tsx and backend/src/tools.js.
export type ToolId = "check" | "cards" | "map" | "notes" | "paper" | "write" | "words" | "viva" | "plan";
export const TOOLS: Record<ToolId, { name: string; line: string; about: string }> = {
  check: { name: "Check my answer", line: "Marks and advice, like from a board examiner", about: "Write your answer, or take a photo of your copy. You get marks, what is missing, your mistakes and a model answer." },
  cards: { name: "Flashcards", line: "Cards that come back on the right day", about: "Turn a chapter, a text or a photo into cards. What you know comes back later, what you forget comes back today." },
  paper: { name: "Practice paper", line: "MCQs, short and long questions, with the key", about: "A paper like in the final exam. Print it, write it with a clock beside you, and then open the key." },
  viva: { name: "Oral exam", line: "The examiner asks, you answer by voice", about: "Practise for a viva. The AI asks one question after the other, listens to you and gives marks at the end." },
  notes: { name: "Short notes", line: "From a chapter, a text or photos of pages", about: "Long pages become notes for revision: key points, definitions, formulas, and what exams ask about most." },
  map: { name: "Mind map", line: "A whole chapter at one look", about: "The ideas of a chapter as branches and keywords. Good for the evening before an exam." },
  write: { name: "Essays and letters", line: "Corrected, with the reason for every change", about: "Essays, letters, applications and stories in English or Urdu. Get your own text corrected, or a plan to start writing." },
  words: { name: "Word helper", line: "Meaning in Urdu, how to say it, examples", about: "Type or say an English word. You get its meaning in Urdu, how it is spoken, and two sentences." },
  plan: { name: "Study plan", line: "Day by day until your exam", about: "Tell us the date of your exam. Every chapter gets its day, your weak chapters get more time, and the last days are for revision." },
};
export const TOOL_IDS = Object.keys(TOOLS) as ToolId[];
