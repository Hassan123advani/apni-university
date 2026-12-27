import type { Metadata } from "next";
import { JoinView } from "@/views/classroom";
export const metadata: Metadata = { title: "Join a class", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ code: string }> }) { return <JoinView code={decodeURIComponent((await params).code)} />; }
