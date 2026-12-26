import type { Metadata } from "next";
import { Suspense } from "react";
import { allLabs, allSubjects } from "@/lib/courses";
import { Labs } from "@/views/practice";
export const metadata: Metadata = { title: "Coding labs" };
export default function Page() { return <Suspense><Labs start={allLabs()} names={allSubjects()} /></Suspense>; }
