import type { Metadata } from "next";
import { Suspense } from "react";
import { RoomView } from "@/views/classroom";
export const metadata: Metadata = { title: "Class", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense><RoomView id={decodeURIComponent((await params).id)} /></Suspense>; }
