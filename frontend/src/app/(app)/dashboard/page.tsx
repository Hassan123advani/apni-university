import type { Metadata } from "next";
import { Suspense } from "react";
import { Dashboard } from "@/views/learn";
export const metadata: Metadata = { title: "Dashboard" };
export default function Page() { return <Suspense><Dashboard /></Suspense>; }
