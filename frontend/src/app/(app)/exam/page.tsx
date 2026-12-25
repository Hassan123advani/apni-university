import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamView } from "@/views/exam";
export const metadata: Metadata = { title: "Exams" };
export default function Page() { return <Suspense><ExamView /></Suspense>; }
