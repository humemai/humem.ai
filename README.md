# humem.ai

Public website for HumemAI, an open source organization building memory systems for agentic AI.

## Pages

Page headers lead straight from the introduction and actions into the first section. Use illustrations on cards and keep explanatory figures in the page body.

- `/` home, `/software`, `/research`, `/news`: the open source software, the research, and the writing around them. Software is what you install or run; Research is what you read and cite. Each project has one page, under `/software/<slug>` or `/research/<slug>`, and a project can also have a card in the other section (`crossListing`). The map from slug to section is `src/lib/projects/sections.ts`. The order of the keys in that file is the order of the cards.
- `/about`, `/contact`: the organization itself. Contributing is described on `/software` and `/research`, since everything there is open. HumemAI is an open source organization; the site must not suggest a product, pricing, or hosted tier.
- `/product`, `/pricing`, and `/careers` were removed on 2026-09-16 and redirect permanently (see `next.config.ts`).

The official MCP Registry checks ownership of the `ai.humem` namespace through a [public verification file](public/.well-known/mcp-registry-auth). See the [deployment check](docs/design/test-devices.md#mcp-registry-verification).

## Development

```bash
npm install
npm run dev
```

Before pushing a change to pages, links or layout, run `npm run precheck`. It takes about 3.5 minutes. It first checks that the vendored design system in `public/brand/` still matches the hash in its `VERSION.md` (`public/brand/verify.sh`, so a hand edit of the copy fails), then runs the lint and a production build, then checks every URL in `scripts/legacy-urls.json` (the ledger of published URLs: each must answer 308 to its new page in one hop), every URL in the sitemap, and every sitemap page on the six test devices (the core pages also in the dark scheme) for horizontal overflow, console errors, exactly one h1, a page header without an illustration, broken images, images without an alt attribute, and cropped illustrations (an image or figure with one ground color in its corners whose content the box it is shown in cuts off). It needs Chromium (set `PLAYWRIGHT_CHROME`, have `~/.cache/ms-playwright/chromium-1259`, or run `uvx --from playwright==1.66.0 playwright install chromium`). Format and lint with `uvx pre-commit==4.7.0 run --all-files` (Biome with its defaults except two-space indentation and a line width of 120, config in `biome.jsonc`, plus file hygiene and actionlint; CI runs it on every pull request). Biome does not format `public/brand/` (the vendored design system), `src/data/dbbench/` (generated elsewhere), `src/data/streaming-vector-bench.json` (generated) or Markdown and MDX content, and it does not sort imports, because Next.js emits the CSS of modules in import order. ESLint (`eslint .`, the flat config of `eslint-config-next`) stays for the Next.js rules. For smaller changes, run `npm run lint` and `npm run build` (the build also runs `scripts/check-spacing-tokens.mjs`, which fails when a child of a prose column carries its own vertical margin, `scripts/check-item-tables.mjs`, which fails on a markdown table in a project page, `scripts/check-summary-length.mjs`, which fails when a project card summary is outside 20 to 28 words or 130 to 170 characters, and `scripts/check-hero-buttons.mjs`, which fails when a project page's first two links, or a news post's hero actions, break the [button rule](https://github.com/humemai/design-system#buttons-and-links) of the design system). On pull requests, [precheck](.github/workflows/precheck.yml) always runs these build and URL checks when site paths change. For edits to existing articles, project descriptions, the Streaming Vector Bench data, or their images, it can [limit browser checks to the affected pages](docs/design/test-devices.md#which-pages-run). Shared or uncertain changes get the full suite. Local checks, pushes to main, daily checks, and manual runs keep full browser coverage. Check a layout change rendered, not only built: in light and dark mode, on the six devices in `docs/design/test-devices.md` (360 to 1920 px).

## MMDBBench payload

The benchmark was called DBBench until 2026-11-07. Its old pages (`/research/dbbench` and the lane URLs under it) answer 308 to the new ones (`next.config.ts`, `scripts/legacy-urls.json`). There are no lane pages: `/research/mmdbbench` is the latest run on one page, each lane is a section of it, and the lane URLs of the older names (`src/lib/dbbench/legacy-lanes.ts`) answer 308 to `/research/mmdbbench#<section>`.

While no run is published (`src/data/dbbench/` is empty), `/research/mmdbbench` shows the text in `src/lib/projects/items/dbbench.ts`. The MMDBBench pages render one page model per run, `src/data/dbbench/<YY.MM>.json`, built by `experiments/page_build.py` in `humemai/mmdbbench` and copied here unchanged (spec: `experiments/PAGE-SPEC-v2.md` there). `/research/mmdbbench` is the latest run (it moves to each new run when published, and links every earlier run); `/research/mmdbbench/<YY.MM>` is that run as published (only broken links are fixed) and links the newer run. The site types no number and no lane text: the sections, the shared notes, the `details` blocks, the tables and the "not run yet" lines all come from the model (`src/lib/dbbench/runs.ts`, `src/app/_projects/dbbench-run-page.tsx`). `scripts/check-dbbench-pages.mjs` runs in `npm run build` and fails on a duplicate section id or title, a dead in-page link, a link that is not https, a table block without its table, a markdown table or an em dash. A served ArcadeDB row that has a `client_twin` gets a second, labelled row under it. Precision rows use the Precision column; rows that carry `models` get a last column, Models. A table shows its declared gaps, then its other notes in a `details` element. The robots tag still follows `DBBENCH_INDEXABLE` in `src/lib/dbbench/config.ts`.

## Streaming Vector Bench payload

The result tables on `/research/streaming-vector-bench` come from `src/data/streaming-vector-bench.json`, generated from the benchmark's README, the four full tables in `docs/results.md`, and the published run records ([humemai/streaming-vector-bench](https://github.com/humemai/streaming-vector-bench)). To refresh it: `node scripts/streaming-vector-bench-tables.mjs <path to that README.md>`. A missing value shows as "no result". The page's text is in `src/lib/projects/items/streaming-vector-bench.ts`.

Use a checkout with the published `results/` beside the README. The generator checks reported stops and totals against each run’s operation counts. At each size the table and bold values use only libraries that finished every run of both tests. Names and affected tests go below each table. Check the selected findings on each refresh to keep out scores from partial runs. The reference scan is outside the library comparison. The million-vector sliding window example uses the median of each run’s initial checkpoint p99, in-stream search-call p99, and scheduled search p99. The generator checks the ranking across all qualifying libraries and matches scheduled times to the size table. If a new warning appears, handle it in the generator and page before refreshing. Keep citations inline in the related work section.

## Production

```bash
npm run build
npm run start
```

## Design

The brand comes from [humemai/design-system](https://github.com/humemai/design-system): oxblood `#892122` (rose `#E88E8B` in dark mode), Newsreader headlines, Schibsted Grotesk for everything else, DM Mono for code, and the tile icon. A copy is vendored into `public/brand/`; don't edit it there. `src/app/globals.css` imports its `tokens.css` and maps the site's own variable names (`--accent`, `--foreground`, ...) onto the `--hm-*` tokens, `src/app/layout.tsx` loads the three faces with `next/font`, and the header, footer and favicon use its logo files. To update, change the design system, then from its checkout run `scripts/vendor-into.sh ../humem.ai/public/brand`; `public/brand/verify.sh` checks the copy.

Website illustration prompts live in `docs/design/image-prompts.md`. The illustrations use the same palette; `scripts/recolor.py` in the design system converts an image drawn in the old teal and coral.
Chrome DevTools test devices for responsive checks live in `docs/design/test-devices.md`.
The page widths (the 1180px frame, the 736px text column, and when tables and figures leave it) are in `docs/design/layout-widths.md`.
