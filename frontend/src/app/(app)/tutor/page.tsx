import type { Metadata } from "next";
import { Suspense } from "react";
import { TutorView } from "@/views/practice";
export const metadata: Metadata = { title: "AI Tutor", description: "Ask questions by text, voice or photo, make flashcards and plan revision.", alternates: { canonical: "/tutor" } };
export default function Page() { return <Suspense><TutorView /></Suspense>; }
