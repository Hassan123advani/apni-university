import type { Metadata } from "next";
import { Suspense } from "react";
import { TopicView } from "@/views/learn";
export const metadata: Metadata = { title: "Topic" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense><TopicView id={decodeURIComponent((await params).id)} /></Suspense>; }
