import type { Metadata } from "next";
import { Suspense } from "react";
import { Hackathons } from "@/views/hackathons";
export const metadata: Metadata = { title: "Hackathons" };
export default function Page() { return <Suspense><Hackathons /></Suspense>; }
