import type { Metadata } from "next";
import { Suspense } from "react";
import { FeatureTour } from "@/components/FeatureTour";

export const metadata: Metadata = { title: "Explore Taleem", description: "Step-by-step guides for learners, teachers and mentors." };
export default function Page() { return <Suspense><FeatureTour /></Suspense>; }
