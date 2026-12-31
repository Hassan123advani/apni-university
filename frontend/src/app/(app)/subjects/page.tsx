import type { Metadata } from "next";
import { Suspense } from "react";
import { allSubjects } from "@/lib/courses";
import { Subjects } from "@/views/learn";
export const metadata: Metadata = { title: "BSCS, BBA, MS DSAI and MS IBF Courses" };
export default function Page() { return <Suspense><Subjects start={allSubjects()} /></Suspense>; }
