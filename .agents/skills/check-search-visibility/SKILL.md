---
name: check-search-visibility
description: Check whether an exact question surfaces a page or brand in Bing, Google, GPT-6.2 Sol and a second search-enabled AI. Use for organic positions, AI citations and recommendations, and replaying the queries the first AI used.
---

# Check search visibility

Record the literal question, target URL or draft, domain and brand aliases privately. Use an existing question when possible and label any proposed question. Preserve spelling, punctuation and language. Run each question independently and separate branded from unbranded samples.

## 1. Collect first answers before reading the target

Start two fresh agents with neutral names and no inherited conversation (`fork_turns="none"` where supported). Keep the target, expected outcome, prior reports and other answers out of their prompts. Preserve brands already in the question.

Use an empty working directory when possible. A fresh conversation can still see the project. In a shared workspace add a neutral instruction to answer from the public web without inspecting local files or project context. Keep applicable sourcing rules. Disclose any visible project clues or source restrictions. Discard a run that consulted the project and retry in isolation if possible.

- **First AI.** Use web-enabled `gpt-6.2-sol` when available and permitted. In isolation send only the exact question. Let it decide whether to search. Save the first answer and citations before following up. Record the actual model. If Sol is unavailable, label any permitted substitute separately and leave Sol unmeasured.
- **Provider researcher.** Give the second agent the question and provider names. Enter it separately in Bing Search, Google Search and a fresh conversation with another search-enabled AI such as Perplexity. Honor a user-specified provider. Save that AI's first answer and citations verbatim, separate from researcher commentary. Record the model if shown.

Give the provider researcher the browser instructions below. If delegation is unavailable, run accessible checks directly and disclose missing independent samples. Use Bing's own UI, API or specifically attributed connector.

### Google and Perplexity in a visible browser

Use headful Chromium for Google (including every replay) and Perplexity. From the repository root run each command separately with the literal question as one argument. Use a graphical session and allow GUI and network access. The helper uses Playwright Core from the project's dev dependencies and defaults to `/usr/bin/chromium`. Set `CHROMIUM_PATH` for another installation.

```sh
npm run --silent visibility:browser -- google 'literal question'
npm run --silent visibility:browser -- perplexity 'literal question'
```

Each invocation opens a fresh browser, declines optional cookies when recognized, submits once through the provider's form and prints JSON. If verification appears, promptly tell the user which window needs attention. Allow the same window up to 90 seconds to resume. Leave challenges to the user. On persistent verification or a sign-up wall, record the blocker and skip further attempts for that provider.

Treat `review` as raw evidence. Check Google's displayed query and rendered text against the heading links. Exclude grouped results and ads from organic positions, keep unfinished overviews unmeasured, and leave null destinations unresolved. For Perplexity verify that the answer is complete and relevant. Inline links may omit sources behind a collapsed control. Mark incomplete citations as such. If extraction fails, inspect the provider in a visible browser when possible. Otherwise report unavailable. Never substitute headless requests or generic web results for these providers.

## 2. Verify each search observation

Submit the question once per engine as a single literal query. Add no quotes, operators, suggested brands or review instructions. For Bing URLs, encode the raw text once as `q`. The offline helper generates the URL with `node scripts/visibility.mjs 'literal question'` from the skill directory.

- Record provider, date, locale if known, requested query, displayed query and any correction. Check the first five visible organic results or as many as accessible. Keep titles, destination links and displayed order. Separate ads, AI summaries and their citations.
- If the query changed, retain the corrected results separately. If the results are wholly unrelated or ignore an explicit site restriction, verify the displayed query and try a legitimate alternate provider interface if available. Preserve suspect evidence and exclude it from ranking conclusions.
- Log blockers per provider, distinguish attempted from skipped queries and continue other checks. Unavailable observations have no measured depth or position.

## 3. Recover and replay the first AI's searches

After saving its answer, ask the **same agent** without another search for the exact submitted queries, filters, visible results in returned order where available, sources used and any local context consulted. Prefer tool records and label self-reports. Preserve blended lists as blended. Distinguish a confirmed no-search answer from unavailable search history. Never reconstruct queries from citations.

Have the provider researcher replay each distinct observed query verbatim on Bing and Google using the same checks. Reuse an observation only for identical query and settings within this run. Preserve operators and explain any limits on which sites could appear. Keep replays separate from the original question and the AI's own results.

## 4. Score and compare

Only now read the target. Report the exact question, first answers or faithful excerpts with citations, exact searches and a compact table with one row per provider and query. Include original vs replay, status, inspected depth and links. Score signals separately.

- **Organic results.** Distinguish exact page and other pages on the domain. Use actual destination URLs and verify uncertain redirects or canonical aliases. Give positions only for reliable ordering. Bound misses to the number inspected. Draft rankings remain unmeasured.
- **AI answers.** Count a brand only in visible prose and confirm ambiguous aliases in context. A link in the answer is a citation. Count a recommendation only with explicit advice to use the resource. Identify the first recommendation separately from citation order. Exclude missing or unreliable evidence from rates and show denominators.

For repeatable matching, pipe one verified observation as JSON into `node scripts/visibility.mjs` (Node 26, relative to this skill). These examples cover an engine and an AI respectively.

```json
{"target":"https://example.org/guide","organic":["https://elsewhere.test/","https://example.org/guide#tips"]}
```
```json
{"target":"https://example.org/guide","aliases":["Example"],"prose":"Try Example.","citations":["https://example.org/"]}
```

Supply only a contiguous organic list from position one. For a single `site:` restriction, include the required hostname as `"expectedHost":"example.org"` to reject off-domain results. Check path restrictions manually.

Strip URLs and source lists from prose while retaining visible link labels. Omit unobserved fields (`null` in output). Use `citations: []` for a visible answer with no links. The helper ignores fragments and common tracking parameters, uses the target host and its subdomains, and flags whole-name candidates for human review.

Tie suggested edits to observed intent, answer details or competing results. Apply project sourcing rules before using discoveries as editorial facts. Treat the run as a dated sample. Search volume and causal changes require separate evidence. For retests use fresh agents, the same question, locale, depth and models. Flag differences before comparing like observations.
