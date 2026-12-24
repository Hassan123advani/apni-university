import type { Metadata } from "next";
import { Suspense } from "react";
import { QuizView } from "@/views/practice";
export const metadata: Metadata = { title: "Quizzes" };
export default function Page() { return <Suspense><QuizView /></Suspense>; }
