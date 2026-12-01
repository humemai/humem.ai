# humem.ai

Public website for HumemAI, an open source organization building memory systems for agentic AI.

## Pages

- `/` home, `/software`, `/research`, `/news`: the open source software, the research, and the writing around them. Software is what you install or run; Research is what you read and cite. Each project has one page, under `/software/<slug>` or `/research/<slug>`, and a project can also have a card in the other section (`crossListing`). The map from slug to section is `src/lib/projects/sections.ts`. The order of the keys in that file is the order of the cards.
- `/about`, `/contact`: the organization itself. Contributing is described on `/software` and `/research`, since everything there is open. HumemAI is an open source organization; the site must not suggest a product, pricing, or hosted tier.
- `/product`, `/pricing`, and `/careers` were removed on 2026-09-16 and redirect permanently (see `next.config.ts`).

## Development

```bash
npm install
npm run dev
```

Before pushing a change to pages, links or layout, run `npm run precheck`. It takes about 3.5 minutes. It first checks that the vendored design system in `public/brand/` still matches the hash in its `VERSION.md` (`public/brand/verify.sh`, so a hand edit of the copy fails), then runs the lint and a production build, then checks every URL in `scripts/legacy-urls.json` (the ledger of published URLs: each must answer 308 to its new page in one hop), every URL in the sitemap, and every sitemap page on the six test devices (the core pages also in the dark scheme) for horizontal overflow, console errors, exactly one h1, broken images, images without an alt attribute, and cropped illustrations (an image or figure with one ground color in its corners whose content the box it is shown in cuts off). It needs Chromium (set `PLAYWRIGHT_CHROME`, have `~/.cache/ms-playwright/chromium-1248`, or run `uvx --from playwright==1.55.0 playwright install chromium`). For smaller changes, run `npm run lint` and `npm run build` (the build also runs `scripts/check-spacing-tokens.mjs`, which fails when a child of a prose column carries its own vertical margin, `scripts/check-item-tables.mjs`, which fails on a markdown table in a project page, `scripts/check-summary-length.mjs`, which fails when a project card summary is outside 20 to 28 words or 130 to 170 characters, and `scripts/check-hero-buttons.mjs`, which fails when a project page's first two links, or a news post's hero actions, break the [button rule](https://github.com/humemai/design-system#buttons-and-links) of the design system). The same `npm run precheck` runs on every pull request that touches `src/`, `public/`, `scripts/`, the dependencies or the config (`.github/workflows/precheck.yml`), so a red check blocks the merge; run it locally first so the PR starts green, and again after any later edit. Check a layout change rendered, not only built: in light and dark mode, on the six devices in `docs/design/test-devices.md` (360 to 1920 px).

## MMDBBench payload

The benchmark was called DBBench until 2026-11-07. Its old pages (`/research/dbbench` and the lane URLs under it) answer 308 to the new ones (`next.config.ts`, `scripts/legacy-urls.json`). There are no lane pages since 2026-11-14: `/research/mmdbbench` is the whole benchmark on one page, each lane is a section of it, and `/research/mmdbbench/<lane>` (and the same lane URLs under the older names) answers 308 to `/research/mmdbbench#<lane>`. Code identifiers, `src/lib/dbbench/` and the payload file name keep the old name until `refresh_web_page.py` in `humemai/mmdbbench` writes the payload under the new one.

The MMDBBench page (`/research/mmdbbench`) reads one file, `src/data/dbbench-benchmarks.json`, written by `refresh_web_page.py` in `humemai/mmdbbench` (`experiments`), which also checks that every `tableId` in `src/lib/dbbench/lanes.ts` has rows. The reader is `src/lib/dbbench/payload.ts`. While the file is absent, or carries no row, the page shows the method and the lanes and no number. With the file, the page shows its status block (the payload's `status`: a stamp line with the instrument, the ArcadeDB release and the day the data was generated, then which release the rows are and what the rerun of the final release does to them, written from `experiments/page_status.json` in `humemai/mmdbbench`), the machine, the shared conditions and, in each lane's section, every table of that lane the payload carries (`src/lib/dbbench/results.ts`); a table the payload does not carry is left out, and a lane with no table says its results are not in yet. A served ArcadeDB row that has a `client_twin` gets a second, labelled row under it (the same cell through the benchmark's own lean HTTP client, a sensitivity that is not part of the headline). Precision `pq` rows use the Precision column like any other. A table whose rows carry `models` (the cross-model tables and the coverage table) gets a last column, Models. The robots tag still follows `DBBENCH_INDEXABLE` in `src/lib/dbbench/config.ts`.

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
