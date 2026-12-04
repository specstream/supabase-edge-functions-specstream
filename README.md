# Supabase Edge Functions for RAG web grounding and clean Markdown extraction

Two Supabase Edge Functions in Deno TypeScript that give your app's model the live web through [SpecStream](https://specstream.ai/search-api?src=gh-supabase), the live web data engine. `web-grounding` searches, reads the top pages and hands back cited context ready for a prompt. `extract-markdown` turns any page, PDF or Office file into clean Markdown for chunking into `pgvector`. No dependency beyond Deno.

| Function | What it does | Cost per call |
|---|---|---|
| `POST /functions/v1/web-grounding` | `{"query": "...", "pages": 3}` → ranked sources, the top pages as Markdown, joined as numbered context | 1 fast search ($1 per 1,000) plus the pages read ($0.80 per 1,000) |
| `GET /functions/v1/web-grounding` | live check | free, no key |
| `POST /functions/v1/extract-markdown` | `{"urls": [...]}` up to 20 → `pages[].markdown` | $0.80 per 1,000 pages |

The fast tier answers in 937 ms median over 6,548 live calls in the 7 days to December 1, 2026. SpecStream is first on WideSearch and scores 99 on SimpleQA Verified.

## Run

```bash
git clone https://github.com/specstream/supabase-edge-functions-specstream
cd supabase-edge-functions-specstream
deno check supabase/functions/*/index.ts
deno run --allow-net --allow-env supabase/functions/web-grounding/index.ts &
curl http://localhost:8000/          # live, no key, nothing charged
```

```json
{"ok":true,"drop_in_apis":70,"routes":78}
```

Get a key under Agents & API at [specstream.ai/workspace](https://specstream.ai/workspace). A new account gets $2 of credit with no card, which is 2,000 fast searches.

## Deploy to your Supabase project

Copy `supabase/functions/` into your project (the `_shared` folder is imported, not deployed), then:

```bash
supabase secrets set SPECSTREAM_API_KEY=your_key
supabase functions deploy web-grounding
supabase functions deploy extract-markdown
```

The key stays a project secret on Supabase. Functions keep Supabase's JWT check, so only your signed in users can call them:

```ts
const { data } = await supabase.functions.invoke("web-grounding", {
  body: { query: "What changed in Postgres 17 logical replication?", pages: 3 },
});
// data.context: "[1] title, url and page Markdown, then [2] and so on"
// data.cited:   [{ title, url, status }], one per page in the context
```

Put `data.context` in your prompt and ask the model to cite `[1]`, `[2]`. To fill a `pgvector` table, call `extract-markdown`, split `pages[i].markdown` on headings and embed each chunk with `url` as its source.

Every reply field is read null safe. A SpecStream error comes back with its status and body, so a wrong key reads `401` with `invalid_token`.

## Moving Google CSE or Bing code you already have

SpecStream also answers the Google Custom Search JSON API and Bing Web Search v7 in their own shapes, so a function that calls either keeps its parsing code:

```diff
- https://www.googleapis.com/customsearch/v1?key=GOOGLE_KEY&cx=CX&q=...
+ https://api.specstream.ai/customsearch/v1?key=SPECSTREAM_KEY&q=...
- https://api.bing.microsoft.com/v7.0/search
+ https://api.specstream.ai/v7.0/search
```

Google ends the Custom Search JSON API on January 1, 2027, and Microsoft retired the Bing Search APIs in August 2025. SpecStream answers 70 APIs in all.

## Prices

| | Price |
|---|---|
| Free credit on sign-up | $2, which is 2,000 fast searches, no card |
| Fast search, every drop-in route | $1 per 1,000 |
| Extract API, page text as Markdown | $0.80 per 1,000 pages |
| [Monthly Pro Pass](https://specstream.ai/v1/billing/credit-plans/checkout?plan=starter) | $49 a month: 5,000 ready list rows a month and $49 of API credit |

## Links

* Search API: [specstream.ai/search-api](https://specstream.ai/search-api)
* Extract API: [specstream.ai/extract-api](https://specstream.ai/extract-api)
* Every drop-in API: [specstream.ai/migrate](https://specstream.ai/migrate)
* Prices: [specstream.ai/pricing](https://specstream.ai/pricing)

## Related data and plans

* Side by side: [SerpApi alternative](https://specstream.ai/alternatives/serpapi), [Exa alternative](https://specstream.ai/alternatives/exa), [Tavily alternative](https://specstream.ai/alternatives/tavily), [Firecrawl alternative](https://specstream.ai/alternatives/firecrawl)
* Open samples with DOIs: [SpecStream tools](https://zenodo.org/records/23904369) and [Open Web Authority 100K](https://zenodo.org/records/24798026)
* API reference, quickstarts and the MCP server: [specstream.ai/docs](https://specstream.ai/docs)
* Every request ready to run in Postman: [SpecStream API collection](https://www.postman.com/specstream-9463290/specstream/collection/b1o0cmn/specstream-api)
* Ready datasets searched in plain words: [dataset finder](https://specstream.ai/tools/dataset-finder)
* Current offers: [specstream.ai/deals](https://specstream.ai/deals)
* Monthly plans: Starter $49, Growth $199 and Scale $499, each fee paid back as API credit; Enterprise from $2,500 a month. Every new account starts with $2 of credit, no card: [specstream.ai/pricing](https://specstream.ai/pricing)

## License

MIT
