import type { Metadata } from "next";
import { Suspense } from "react";
import { Welcome } from "@/components/Auth";
export const metadata: Metadata = { title: "Finish your account" };
export default function Page() { return <Suspense><Welcome /></Suspense>; }
