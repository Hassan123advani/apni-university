import type { Metadata } from "next";
import { Suspense } from "react";
import { TutorView } from "@/views/practice";
export const metadata: Metadata = { title: "AI tutor" };
export default function Page() { return <Suspense><TutorView /></Suspense>; }
