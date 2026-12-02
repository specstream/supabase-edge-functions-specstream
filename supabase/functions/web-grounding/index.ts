// Web grounding for RAG: search the live web, read the top pages as Markdown, return them as model context.
//
//   POST /functions/v1/web-grounding   {"query": "...", "pages": 3, "max_chars": 6000}
//   GET  /functions/v1/web-grounding   live check, no key needed, nothing charged
//
// One call costs one fast search ($1 per 1,000) plus the pages read ($0.80 per 1,000).
import { cors, dialects, extract, fail, json, webSearch } from "../_shared/specstream.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (req.method === "GET") {
      const all = await dialects();
      return json({ ok: true, drop_in_apis: new Set(all.map((d) => d.name)).size, routes: all.length });
    }
    const { query, pages = 3, max_chars = 6000 } = await req.json().catch(() => ({})) as {
      query?: string;
      pages?: number;
      max_chars?: number;
    };
    if (!query) return json({ error: 'Send {"query": "..."}' }, 400);

    const sources = await webSearch(query, 10);
    const urls = sources.map((s) => s.url).filter((u): u is string => Boolean(u)).slice(0, Math.min(Math.max(pages, 1), 10));
    const read = urls.length ? await extract(urls) : [];
    const context = read
      .filter((p) => p.text)
      .map((p, i) => `[${i + 1}] ${p.title ?? ""}\n${p.url ?? ""}\n\n${(p.text ?? "").slice(0, max_chars)}`)
      .join("\n\n---\n\n");
    return json({
      query,
      sources,
      context,
      cited: read.map((p) => ({ title: p.title ?? null, url: p.url ?? null, status: p.status ?? null })),
    });
  } catch (err) {
    return fail(err);
  }
});
