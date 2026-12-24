"use client";
export default function ErrorPage({ reset }: { reset: () => void }) { return <main className="mx-auto max-w-xl px-4 py-20"><h1>This page stopped working</h1><p className="mt-3">Your saved progress is safe.</p><button className="btn mt-6" onClick={reset}>Open it again</button></main>; }
