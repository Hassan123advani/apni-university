import Link from "next/link";
export default function NotFound() { return <main className="mx-auto max-w-xl px-4 py-20"><h1>This page does not exist</h1><p className="mt-3">The link may be old or typed wrong.</p><div className="mt-6 flex gap-3"><Link className="btn" href="/#classes">Choose your class</Link><Link className="btn btn-line" href="/">Home</Link></div></main>; }
