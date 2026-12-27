import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkView } from "@/views/classwork";
export const metadata: Metadata = { title: "Class work", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense><WorkView id={decodeURIComponent((await params).id)} /></Suspense>; }
