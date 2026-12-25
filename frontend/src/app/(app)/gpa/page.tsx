import type { Metadata } from "next";
import { Suspense } from "react";
import { GpaView } from "@/views/progress";
export const metadata: Metadata = { title: "GPA calculator" };
export default function Page() { return <Suspense><GpaView /></Suspense>; }
