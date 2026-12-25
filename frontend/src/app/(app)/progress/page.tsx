import type { Metadata } from "next";
import { Suspense } from "react";
import { ProgressView } from "@/views/progress";
export const metadata: Metadata = { title: "My progress" };
export default function Page() { return <Suspense><ProgressView /></Suspense>; }
