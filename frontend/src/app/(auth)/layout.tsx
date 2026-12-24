import { Wordmark } from "@/components/Shell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh px-4 py-8 sm:py-14"><div className="mx-auto max-w-lg"><Wordmark /><main className="sheet mt-5 p-5 sm:p-8">{children}</main></div></div>;
}
