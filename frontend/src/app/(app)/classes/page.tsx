import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { tracks } from "@/lib/courses";
import { Classes } from "@/views/classes";
export const metadata: Metadata = { title: "School and college", description: "Matric and Inter for every board of Pakistan: Sindh, Karachi, Aga Khan, Punjab, Federal, Khyber Pakhtunkhwa, Balochistan, and Cambridge O and A Level. Chapters, notes, quizzes and official textbooks, free.", alternates: { canonical: "/classes" } };
export default function Page() { return <><PageHead title="School and college">Choose your board and your class. You get its chapters in the right order, its official books, and quizzes for each chapter.</PageHead><Classes tracks={tracks} /></>; }
