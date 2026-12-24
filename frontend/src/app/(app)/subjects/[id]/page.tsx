import type { Metadata } from "next";
import { Suspense } from "react";
import { SubjectView } from "@/views/learn";
export const metadata: Metadata = { title: "Subject" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense><SubjectView id={decodeURIComponent((await params).id)} /></Suspense>; }
