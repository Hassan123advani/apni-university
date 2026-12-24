import type { Metadata } from "next";
import { Suspense } from "react";
import { HackathonView } from "@/views/hackathons";
export const metadata: Metadata = { title: "Hackathon" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense><HackathonView id={decodeURIComponent((await params).id)} /></Suspense>; }
