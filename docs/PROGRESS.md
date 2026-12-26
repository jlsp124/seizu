# GitHub Pages release · 26 December 2026 UTC

[Open Seizu](https://jlsp124.github.io/seizu/) · [Pages deployment](https://github.com/jlsp124/seizu/actions/runs/51886474351) · [First map refresh](https://github.com/jlsp124/seizu/actions/runs/51886597615)

Published the owner-approved live view from source `6558db3` as `gh-pages` commit `261a2b0`. `npm.cmd test` passed 19 tests. Both `npm.cmd run build` and `npm.cmd run build:pages` succeeded. The static release had 17 files and 2,038,367 bytes before adding the workflow. The two node summaries contain country counts and coarse cells. No previous replay pack is served.

Verified all time ranges, inspected the map, tested cinematic mode and checked the signed-out site in Chrome. The first static rehearsal timed out waiting for a shared transaction. Repeating the check confirmed matches. `npm.cmd run review:live` against the public URL passed, including offline recovery. A 240-frame desktop sample averaged 59 fps with a 17.9 ms 95th percentile interval. Mobile checks used emulation.

Public history runs directly against the data providers. Transactions and prices stream while visible. BTC Nodes lacks browser cross-origin access. The protected Pages branch refreshes the dated map twice hourly via GitHub Actions, subject to scheduling, caching and provider availability. Verified a refresh from dispatch on `main` through deployment and checked the newer public timestamps. No changes to the Pages environment branch rules. Original code licensing remains undecided.

---

# Interactive mempool · 26 December 2026 UTC

[Open the local preview](http://127.0.0.1:7170/) · [Using the controls](../README.md) · [Sources](SOURCES.md)

`live-observatory` remains local. GitHub Pages and the original instructions are unchanged. One selectable star now represents one observed arrival, with age, amount, fee rate, reported times and an explorer link. Added BTC/USD, queue and fee estimates, recent blocks, aggregate history from 2009, country search and sampled area counts. H follows transaction destinations, explores history or tours countries.

- `npm.cmd run build` passed. The 14-file preview occupies 2,021,220 bytes. No additional dependencies, persistent transaction data or chain download. `npm.cmd run preview -- --strictPort` is serving the build and aggregate routes on loopback.
- `npm.cmd test` passed 19 tests covering the existing replay and new data handling. Live inspection found the oldest block first in the initial message. Both block orders now resolve to the highest height. Malformed messages, duplicates, direct returns, stale quotes, missing prices, incomplete days, region aggregation and zoom have test coverage.
- `npm.cmd run review` passed controlled browser checks for star and receipt inspection, animation, reduced motion, queue and price data, history controls, country search, wheel zoom and empty persistent storage. Verified a twelve-destination transaction across nine sizes from 320 × 568 to 1440 × 900. Corrected a mobile overlay and narrow-screen collisions. Reviewed real-feed stills of live arrivals, history, cinematic movement, the globe and regional zoom in Chrome and mobile emulation.
- `npm.cmd run review:live` passed against the three WebSockets, both historical sources and live node map, including offline recovery. In a 240-frame desktop sample Chrome averaged 60 fps, with a 19.3 ms 95th percentile frame interval. Seven of 19 recent transactions had both reports at the sampled moment. This does not establish coverage. Additional preview checks exercised every time window, eight block records, wheel zoom, double-click reset and cinematic history. The confirmed series began on 2009-01-03 and the earliest waiting samples were from December 2016.
- Constraints remain. Individual transfers start on tab activation. Past counts come from public aggregates. A short test cannot establish sustained performance. The node map shows live provider totals and approximate concentrations from a sample. No wallet identity, transaction origin or per-node receipt times can be derived. Public deployment of this revision and the original-code license remain owner decisions.

---

# Local live view · 26 December 2026 UTC

[Open live view](http://127.0.0.1:7170/) · [Commands](../README.md) · [Feed details](SOURCES.md)

Local branch `live-observatory` after owner feedback. The published replay and all original instructions are unchanged. The new entry opens directly on live unconfirmed transfers. There is no replay worker, archive request, timeline or saved session in this build. BTC totals count transfers to different destinations over 30 seconds. Returning change at the original address produces no second branch. New change addresses remain indistinguishable.

- `npm.cmd run build` passed. 14 production files, 1,998,904 bytes in total, with no additional dependencies. `npm.cmd run preview -- --strictPort` serves the local site and node survey on 7170. `npm.cmd test` passed 14 tests, including exact 10 BTC net flow from a 50 BTC input with a 40 BTC direct return, two-source deduplication, expiry, fees, grouping and invalid messages.
- `npm.cmd run review` passed with controlled inputs isolated to Chrome tests. Verified one visible branch, moving and reduced-motion versions, clean display, country controls, no archive requests or persistent browser data. Tested 12 destinations at nine viewport sizes from 320 × 568 through 1440 × 900. A collision between the notice and the top branch was corrected. Inspected the desktop and emulated phone views, the dialog, node map and a short landscape viewport.
- `npm.cmd run review:live` passed with both real feeds, latest survey, network interruption, reconnection and last receipt time. A 240-frame desktop sample averaged 56 fps with a 23 ms 95th percentile frame interval on this laptop. Eight of nine recent transactions had both timestamps at the sample point. That one sample does not establish coverage. The observed survey dated 26 Dec 2026 00:26:13 UTC reported 23,717 reachable nodes with 6,872 located across 97 regions.
- Limits include differing feed clocks, no node-level transaction arrival locations, no basis for sender geolocation or wallet identity, no confirmation follow-up and no multi-hour live test. Browser tests used installed Chrome with mobile emulation. Original code license pending.

---

# Seizu review log · 26 December 2026 UTC

[Public site](https://jlsp124.github.io/seizu/) · [First payment](https://jlsp124.github.io/seizu/#first-transfer) · [Local preview](http://127.0.0.1:7170/) · [Run instructions and coverage](../README.md) · [Credits and terms](SOURCES.md)

The original 11 documents remain unchanged from root commit `28bdf9c`. [Review A](https://github.com/jlsp124/seizu/blob/34db445/docs/PROGRESS.md) records the first install, measurements and deployment. The owner's follow-up authorized public hosting, a cloudless blue and green Earth, visible nodes, 星図, plain language, time navigation, motion at 25× and Live.

## What changed

- [Earth](review/earth.jpg) · [detail](review/earth-detail.jpg) · [clean display](review/display.jpg) · [phone](review/phone-earth.jpg). The dated map groups reachable computers by country. The globe and node data stay independent of historical payments. One orbit tracks 100 blocks.
- [Cosmos](review/cosmos.jpg) · [169](review/169.jpg) · [170](review/170.jpg) · [phone](review/phone-transfer.jpg) · [Ledger](review/ledger.jpg) · [silent recording](review/interaction.webm). A star marks a destination. Value travels through a transaction junction. Successive payments branch off in different directions. The ledger supplies each individual payment in a block.
- From the block menu, try 169 versus 170, or 545 versus 546. Zoom into a timeline group to separate events. A saved block stays in local browser storage. Live pauses replay until you return.

## Results on Windows

| Check | Evidence |
| --- | --- |
| Data | `npm.cmd run prepare:data` verified 1,000 contiguous headers and transaction roots, including heights 171–305 from mempool.space after a Blockstream rate limit. Independent checks at 0, 9, 169, 170, 546 and 999. 526,377 bytes for the block pack. No full chain sync or full consensus validation. |
| Correctness | `npm.cmd test` passed nine tests. Full reconstruction, randomized seek order, 20 first-payment undo cycles, undo for every payment block, filter edges, search, totals, snapshot arithmetic, irregular dates, replacement tips and invalid responses. A simulated 15-year test clock exercises window and tick arithmetic only. |
| Playback | `npm.cmd run build` and `npm.cmd run review` passed against the running production preview on 7170. Chrome observed every consecutive height 0–999 in 40.85 s offline at 25×. Two moving payment heads, orbit and payment notice checked in the browser. All three fonts loaded. No unexpected network requests or console errors. |
| Controls | Desktop at 1440 × 900 and emulated touch at 390 × 844. Tested orbit, zoom, pinch, camera reversal, selection, keyboard list, rewind, jump by date, scrub, reduced motion and clean display. Recorded intro interruption at 348 ms and repeat skip within 1 ms. |
| Exploration | `npm.cmd run review:features -- --live` passed. Country selection, saved block reload, comparison, window stepping and grouped zoom, Ledger lookup, multi-payment selection, filters, pre-creation view and ordered completion of rapid seeks. Latest observed block 981,618. A forced disconnect kept the last observation visible. Reconnection and return to block 496 passed. Live uses mempool.space, after testing a rate-limited alternative. Omit `-- --live` to run locally without internet. |
| Fallback | `npm.cmd run review:recovery` passed. Retried a missing pack, kept Ledger usable during simulated graphics loss, restored WebGL and loaded a static fallback with WebGL disabled. |
| Display | `npm.cmd run review:display` passed. Simulated slow frames reduced the buffer from 1,440 to 1,209 pixels wide. Playback paused at 173 upon simulated tab hiding and resumed. After 60 seconds of drift at 999, collected main-thread JS heap went from 5.67 to 5.97 MB. This short test excludes GPU and worker memory. |
| Publication | Source `3468284` and [Pages build](https://github.com/jlsp124/seizu/actions/runs/51873429335) `76da8f9`. Build with `npm.cmd run build:pages` and publish only the contents of `.work/site/seizu/` at the root of `gh-pages`. The source branch alone does not update Pages. The deployment passed. The anonymous HTTPS index matched the local Pages build byte for byte. Signed-out Chrome verified the archive, fonts, local notices and 169 → 170 → 169 from the public desktop and phone links. Public Live also retrieved block 981,618 and a transaction sample. |

## Performance and disk

AMD Ryzen AI 7 445 with Radeon 840M, ANGLE D3D11, headless Chrome 159.0.8154.108, 1440 × 900 at device pixel ratio 1. In one cold run, page load took 957 ms, Earth first drew at 1,345 ms, the archive was ready at 1,701 ms and the opening settled at 3,999 ms. 15 local responses contained 2,661,117 decoded bytes. Browser storage usage was zero before bookmarking. The app has no persistent data cache and no Cache Storage entries.

| View, 120 frame intervals each | Mean fps | Median | 95th percentile |
| --- | ---: | ---: | ---: |
| Earth | 60.0 | 16.7 ms | 17.2 ms |
| Cosmos | 60.0 | 16.7 ms | 17.5 ms |
| First payment | 60.0 | 16.7 ms | 17.7 ms |

Working tree including Git and dependencies measured about 196 MiB. Production build 2.61 MiB, bundled public files 2.00 MiB, review media 8.92 MiB, dependencies 149.34 MiB, ignored preparation and review work 8.57 MiB, Git 23.80 MiB.

## Limits and decisions

- Coverage ends at 999. The country snapshot has no historical or individual node positions. Single-source Live samples do not measure propagation or total network throughput.
- No price series, verified historical mining estimates or mining-pool attributions in this release. The early archive has no evidence for those comparisons. The app stays silent without cleared effects.
- The original code license remains pending owner confirmation. MIT is recommended. Asset terms are separate.
- Physical phones, screen readers, Safari, Firefox, mixed-monitor scaling, battery life and multi-hour operation remain untested.
