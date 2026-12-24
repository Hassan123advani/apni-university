import type { Metadata } from "next";
import { Suspense } from "react";
import { Compiler } from "@/views/practice";
export const metadata: Metadata = { title: "Compiler" };
export default function Page() { return <Suspense><Compiler /></Suspense>; }
