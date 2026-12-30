import library from "@/data/library.json";
import books from "@/data/books.json";

// Accept catalogue IDs only. Never forward browser credentials or follow
// redirects. Only the official public download action can supply a board PDF.
export const dynamic = "force-dynamic";
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reference = library.find(b => b.id === id);
  const board = books.find(b => b.id === id && b.family === "sindh");
  if (!reference && !board) return new Response(null, { status: 404 });
  const unavailable = () => new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  const options = { cache: "no-store", redirect: "error", signal: AbortSignal.any([request.signal, AbortSignal.timeout(55000)]) } as const;
  try {
    let url = reference?.url;
    if (board) {
      const page = await fetch(board.url, options);
      if (!page.ok) return unavailable();
      const html = await page.text();
      const action = [...html.matchAll(/href\s*=\s*["']([^"']*pdf_proxy\.php\?[^"']+)["']/gi)]
        .map(m => new URL(m[1].replaceAll("&amp;", "&"), board.url))
        .find(u => u.origin === "https://ebooks.stbb.edu.pk" && u.pathname === "/pdf_proxy.php"
          && u.searchParams.get("download") === "1" && "sindh-" + u.searchParams.get("id") === id);
      if (!action) return unavailable();
      url = action.href;
    }
    if (!url) return unavailable();
    const result = await fetch(url, options);
    if (!result.ok || !result.body || !/^(application\/(pdf|octet-stream))\b/i.test(result.headers.get("content-type") || "")) {
      await result.body?.cancel();
      return unavailable();
    }
    return new Response(result.body, { headers: { "Content-Type": "application/pdf", "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline", "Cache-Control": board ? "private, no-store" : "public, max-age=86400" } });
  } catch { return unavailable(); }
}
