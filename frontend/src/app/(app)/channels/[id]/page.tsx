import type { Metadata } from "next";
import { Suspense } from "react";
import { ChannelView } from "@/views/channels";
export const metadata: Metadata = { title: "Channel" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense><ChannelView id={decodeURIComponent((await params).id)} /></Suspense>; }
