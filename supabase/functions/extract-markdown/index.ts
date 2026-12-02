// Clean Markdown from any page, PDF or Office file, for chunking and embedding.
//
//   POST /functions/v1/extract-markdown   {"urls": ["https://..."]}   up to 20, $0.80 per 1,000 pages
import { cors, extract, fail, json } from "../_shared/specstream.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { urls } = await req.json().catch(() => ({})) as { urls?: string[] };
    if (!Array.isArray(urls) || urls.length === 0) return json({ error: 'Send {"urls": ["https://..."]}' }, 400);
    const pages = await extract(urls);
    return json({
      pages: pages.map((p) => ({
        url: p.url ?? null,
        status: p.status ?? null,
        title: p.title ?? null,
        published: p.published ?? null,
        markdown: p.text ?? "",
      })),
    });
  } catch (err) {
    return fail(err);
  }
});
