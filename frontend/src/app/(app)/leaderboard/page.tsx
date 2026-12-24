import type { Metadata } from "next";
import { Suspense } from "react";
import { Leaderboard } from "@/views/learn";
export const metadata: Metadata = { title: "Leaderboard" };
export default function Page() { return <Suspense><Leaderboard /></Suspense>; }
