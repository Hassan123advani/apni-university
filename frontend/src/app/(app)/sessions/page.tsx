import type { Metadata } from "next";
import { Suspense } from "react";
import { Sessions } from "@/views/people";
export const metadata: Metadata = { title: "Live sessions" };
export default function Page() { return <Suspense><Sessions /></Suspense>; }
