import library from "@/data/library.json";

// Retry an open edition directly from its publisher if the local copy fails.
// Only URLs from the bundled catalogue are allowed.
export const dynamic = "force-dynamic";
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ref = library.find(b => b.id === id);
  if (!ref || !ref.url.startsWith("https://")) return new Response(null, { status: 404 });
  try {
    const r = await fetch(ref.url, { redirect: "error", signal: AbortSignal.any([request.signal, AbortSignal.timeout(30000)]) });
    if (r.ok && r.body && r.headers.get("content-type")?.startsWith("application/pdf")) {
      return new Response(r.body, { headers: { "Content-Type": "application/pdf", "Content-Disposition": "inline", "Cache-Control": "public, max-age=86400" } });
    }
    await r.body?.cancel();
  } catch { /* Keep publisher errors out of the browser. */ }
  return new Response(null, { status: 503 });
}
