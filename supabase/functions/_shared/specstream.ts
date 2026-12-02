// SpecStream, the live web data engine, for Deno and Supabase Edge Functions. No dependency.
//   webSearch(q)     GET  /v1/web-search on the fast tier, $1 per 1,000 searches
//   extract(urls)    POST /v1/extract, main text of 1 to 20 pages as Markdown, $0.80 per 1,000 pages
//   dialects()       GET  /v1/search-dialects, no key, nothing charged

const API = "https://api.specstream.ai";

export type Source = { title?: string | null; url?: string | null; snippet?: string | null; published?: string | null };
export type Page = { url?: string | null; status?: string | null; title?: string | null; published?: string | null; text?: string | null };
export type Dialect = { id?: string | null; name?: string | null; replaces?: string | null };

export class SpecStreamError extends Error {
  constructor(public status: number, public body: string) {
    super(`HTTP ${status}: ${body.slice(0, 300)}`);
  }
}

export function apiKey(): string {
  const key = Deno.env.get("SPECSTREAM_API_KEY");
  if (!key) {
    throw new SpecStreamError(
      500,
      "Set the SPECSTREAM_API_KEY secret: supabase secrets set SPECSTREAM_API_KEY=... (Agents & API at https://specstream.ai/workspace)",
    );
  }
  return key;
}

async function call<T>(path: string, init: RequestInit = {}, key?: string): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  headers.set("user-agent", "supabase-edge-functions-specstream/1.0");
  if (key) headers.set("authorization", `Bearer ${key}`);
  if (init.body) headers.set("content-type", "application/json");
  const reply = await fetch(API + path, { ...init, headers, signal: AbortSignal.timeout(90_000) });
  const text = await reply.text();
  if (!reply.ok) throw new SpecStreamError(reply.status, text);
  return JSON.parse(text) as T;
}

export async function webSearch(q: string, num = 10, key = apiKey()): Promise<Source[]> {
  const qs = new URLSearchParams({ q, num: String(num), speed: "fast" });
  const reply = await call<{ data?: { sources?: Source[] | null } | null }>(`/v1/web-search?${qs}`, {}, key);
  return reply.data?.sources ?? [];
}

export async function extract(urls: string[], key = apiKey()): Promise<Page[]> {
  const body = JSON.stringify({ urls: urls.slice(0, 20), format: "markdown" });
  const reply = await call<{ data?: { results?: Page[] | null } | null }>("/v1/extract", { method: "POST", body }, key);
  return reply.data?.results ?? [];
}

export async function dialects(): Promise<Dialect[]> {
  const reply = await call<{ data?: { dialects?: Dialect[] | null } | null }>("/v1/search-dialects");
  return reply.data?.dialects ?? [];
}

export const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
}

export function fail(err: unknown): Response {
  if (err instanceof SpecStreamError) {
    let detail: unknown = err.body;
    try {
      detail = JSON.parse(err.body);
    } catch {
      // the body was not JSON; send it as text
    }
    return json({ error: detail }, err.status);
  }
  return json({ error: String(err) }, 502);
}
