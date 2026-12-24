import type { Metadata } from "next";
import { Suspense } from "react";
import { Labs } from "@/views/practice";
export const metadata: Metadata = { title: "Coding labs" };
export default function Page() { return <Suspense><Labs /></Suspense>; }
