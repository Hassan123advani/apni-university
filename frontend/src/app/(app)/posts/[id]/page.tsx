import type { Metadata } from "next";
import { Suspense } from "react";
import { PostView } from "@/views/channels";
export const metadata: Metadata = { title: "Post" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense><PostView id={decodeURIComponent((await params).id)} /></Suspense>; }
