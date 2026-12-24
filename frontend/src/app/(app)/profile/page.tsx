import type { Metadata } from "next";
import { Suspense } from "react";
import { Profile } from "@/views/people";
export const metadata: Metadata = { title: "Your profile" };
export default function Page() { return <Suspense><Profile /></Suspense>; }
