import type { Metadata } from "next";
import { Suspense } from "react";
import { Mentorship } from "@/views/people";
export const metadata: Metadata = { title: "Mentorship" };
export default function Page() { return <Suspense><Mentorship /></Suspense>; }
