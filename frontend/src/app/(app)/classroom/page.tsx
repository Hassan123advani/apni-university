import type { Metadata } from "next";
import { ClassroomHome } from "@/views/classroom";
export const metadata: Metadata = { title: "Classroom", description: "Teachers give homework and quizzes, students hand in photos, files or text, and marks and comments stay between the two.", alternates: { canonical: "/classroom" } };
export default function Page() { return <ClassroomHome />; }
