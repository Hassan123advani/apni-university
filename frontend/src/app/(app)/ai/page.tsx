import type { Metadata } from "next";
import { ToolsHome } from "@/views/tools";

export const metadata: Metadata = { title: "AI study tools", description: "Free AI tools for school, college and university students in Pakistan: solve a photo of a question, get answers marked like by a board examiner, flashcards, mind maps, practice papers, oral exams and a study plan.", alternates: { canonical: "/ai" } };
export default function Page() { return <ToolsHome />; }
