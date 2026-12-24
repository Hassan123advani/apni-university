import type { Metadata } from "next";
import { Suspense } from "react";
import { LabView } from "@/views/practice";
export const metadata: Metadata = { title: "Coding lab" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense><LabView id={decodeURIComponent((await params).id)} /></Suspense>; }
