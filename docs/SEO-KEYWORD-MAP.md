# Initial US SEO keyword map

Source: user-supplied Semrush US HeySpinner estimates from November 9, 2026. Volume and KD are estimates, search volumes overlap, competitor traffic does not predict traffic to this new website.

| Initial route | Primary keyword | US monthly Volume | KD | Competitor keyword traffic |
|---|---|---:|---:|---:|
| /random-number-wheel/ | random number wheel | 9,900 | 27 | 1,306 |
| /random-number-wheel/1-3/ | pick a number 1-3 | 14,800 | 13 | 325 |
| /random-number-wheel/1-4/ | number randomizer 1-4 | 8,100 | 10 | 149 (AI Overview record, not ordinary rank 1) |
| /random-number-wheel/1-5/ | pick a number 1-5 | 6,600 | 9 | 541 |
| /random-number-wheel/1-6/ | random number generator 1-6 | 3,600 | 20 | 158 |
| /random-number-wheel/1-20/ | random number 1-20 | 2,900 | 19 | 188 |
| /random-number-wheel/1-100/ | random number generator 1-100 | 18,100 | 10 | 90 |
| / (custom wheel) | wheel spinner | 301,000 | 80 | 5,719 (long-term) |

The next planned candidates, numbers 1–2, 1–8, 1–10 and 1–50, are not indexed at launch. Each new page needs independent value, functioning first-load preset, static content, meaningful links and documented GSC evidence.

## Latest private 898-keyword coverage audit — 2026-11-11

The confidential full keyword worksheet is distributed separately to the repository owner. **Do not commit the raw Semrush export or per-keyword traffic estimates to this public repository.**

| Coverage state | Number of keywords | Explanation |
|---|---:|---|
| Maps to built original pages | 535 | URL exists, not evidence of a Google ranking |
| Maps to built P0/P1/P2 candidates | 236 | 150 previously built + 86 newly built number/word routes; hard noindex pending review |
| Maps to other unbuilt ranges | 55 | Other long-tail ranges from keyword research not in original 26-route plan; do not blindly generate |
| Unmapped / ambiguous | 72 | Manually inspect SERP intent before targeting |
| **Total** | **898** | Source keyword inventory preserved without counting duplicate keywords |

All thirteen planned candidate tools are implemented and remain hard noindex: ten number-range presets (1–2, 1–8, 1–10, 1–50, 1–7, 1–15, 1–30, 1–200, 1–1000, 1–10000), plus the Random Letter, Yes/No and Random Word wheels.

Keyword-to-URL mapping is heuristic, not rank evidence; queries may have navigation/AI Overview/direct-answer intent. URL index policy must not be inferred from P0/P1/P2 keyword labels. The full workbook also includes original Volume, KD and competitor estimated traffic and an additional implementation status sheet.

The original 13-route sitemap/index whitelist is unchanged until manually approved for production. All thirteen candidate routes always output `noindex` even when production global index settings are later enabled. Counts reconcile to 535 + 236 + 55 + 72 = 898; these are keyword-to-URL assignments, not achieved rankings.

## New P1 distinct-intent tools (2026-11-11)

Unlike number-range permutations, these are separate tools with distinct controls and user intents, added as **noindex** previews pending page-value and SERP review.

| Candidate route | User-supplied primary keyword | US estimated monthly volume | KD | Distinct experience |
|---|---|---:|---:|---|
| /random-letter-wheel/ | random letter wheel | 480 | 12 | A–Z, vowels, consonants, exclusions, uppercase/lowercase and secure multi-letter draws |
| /yes-or-no-wheel/ | yes and no wheel | 8,100 | 38 | Balanced Yes/No or Yes/No/Maybe with explicit odds and no-repeat rounds |

These figures are historic user-provided US Semrush snapshots and are **not** site traffic. Both URLs remain outside the original sitemap whitelist and carry explicit `noindex` until reviewed. Never infer ranking outcomes from low KD alone. Full proprietary keyword exports remain in the owner's separate local workbook.


## V1.7: complete original 26-route development plan (engineering only)

All **21 tool URLs + 5 supporting URLs** from the source V1.2 plan have code-level implementations. The 13 original launch-whitelist URLs are unchanged; the 13 additional candidates stay noindex and excluded from the sitemap. The below terms are **historical U.S. Semrush estimates supplied by the owner**, not WheelCanvas impressions, traffic or measured rankings.

| Candidate route | Specific observed keyword | U.S. Volume | KD | Estimated competitor visits for that keyword | Source map count |
|---|---|---:|---:|---:|---:|
| /random-number-wheel/1-7/ | 1-7 random number generator | 1,600 | 27 | 211 | 24 |
| /random-number-wheel/1-15/ | random number 1 15 | 720 | 10 | 178 | 14 |
| /random-number-wheel/1-30/ | random number 1-30 | 1,000 | 12 | 82 | 17 |
| /random-number-wheel/1-1000/ | random number 1-1000 | 1,600 | 28 | 211 | 19 |
| /random-number-wheel/1-200/ | pick a number 1-200 | 260 | 16 | 64 | 5 |
| /random-number-wheel/1-10000/ | random number from 1 to 10000 | 590 | 17 | 25 | 1 |
| /random-word-wheel/ | random word wheel | 390 | 39 | 51 | 6 |

**Coverage change:** 86 keyword rows previously mapped to not-yet-built URLs now map to these seven newly implemented candidates. The 55 other not-yet-built rows map to many extra numeric combinations outside the approved 26-page plan (e.g. 1–9, 1–14, 1–12) and should be consolidated or individually validated, not automatically built.

The keyword-coverage worksheet should remain the authoritative per-keyword implementation tracker; this Markdown file deliberately does not expose the raw confidential 898-row report. Engineering build completion and SEO index approval are separate gates.


## 2026-12-01 — index and GEO alignment

The preceding sections document historical keyword research, not today's index policy. Current policy: 10 approved tool URLs (home, number pillar, and ranges 1–3, 1–4, 1–5, 1–6, 1–8, 1–20, 1–30, 1–100), five support URLs, and 11 held tool URLs. No new route or keyword expansion was approved. The 1–8 and 1–30 pages already earned index approval through independently useful station assignment and attendance workflows; both now have matching static GEO facts and WebApplication markup. The optional llms.txt directory must match the 15 approved URLs. All other candidates remain noindex pending independent value and Search Console evidence. No new Semrush or SERP measurements are claimed.

Monthly GitHub crawler diagnostics use synthetic user agents, not verified crawler IPs. Google Search and AI features depend on actual accessibility, indexing and useful visible content, not llms.txt or special markup: https://developers.google.com/search/docs/appearance/ai-features and https://developers.google.com/search/docs/fundamentals/ai-optimization-guide. OpenAI search access guidance: https://developers.openai.com/api/docs/bots. Inspect actual verified-bot requests and Search Console/Bing reports separately.
