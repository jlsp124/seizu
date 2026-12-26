# Review A · 25 December 2026

The original 11 documents remain unchanged from root commit `28bdf9c`. Development and the first review ran on loopback. The repository is now public, with source on `main` and the static build on `gh-pages`.

## GitHub Pages

[Open Seizu](https://jlsp124.github.io/seizu/) or [start at block 169](https://jlsp124.github.io/seizu/#first-transfer). The public release uses `npm run build:pages` and the root of the `gh-pages` branch. Publish the contents of `.work/site/seizu/` to that branch when updating the site. Pushing only to `main` leaves the live build unchanged.

The [first Pages deployment](https://github.com/jlsp124/seizu/actions/runs/51867864559) passed. Signed-out Chrome loaded the HTTPS site and the direct shortcut at 1440 × 900 and an emulated 390 × 844. Both views loaded the local assets, archive and notices, and passed the 169 → 170 → 169 replay. The original code license decision remains open.

## Acceptance checks

| Review A check | Result | Evidence |
| --- | --- | --- |
| Install and build | Pass | Node 24.22.1, `npm.cmd ci --no-audit --no-fund`, `npm.cmd run build`, `npm.cmd run preview -- --strictPort`. npm reported an install-script policy warning for Sharp. Its packaged native binary worked for asset preparation and capture. |
| Runtime offline | Pass | `npm.cmd run review` checked the loopback-only cold load and both local fonts, then disabled networking in the browser and observed every consecutive height from 0 to 170 at the 25 blocks/s setting. No unexpected console warnings, errors or failed requests. |
| Earth | Pass | [Overview](review/earth.jpg), [detail](review/earth-detail.jpg), [display](review/display.jpg). Inspected the rim, relief, cloud contrast and night emission after orbit and zoom. No visible seam in inspected views. Analytic sphere and separate maps in GLSL, no Blender dependency. |
| Controls and camera | Pass | [Silent 17.56 s walkthrough](review/interaction.webm), [Cosmos](review/cosmos.jpg). Tested orbit, zoom, interruption, switching back, retained height, keyboard list selection, play, step, date jump, scrub, H, Escape, touch recovery and reduced motion. The interrupted intro ended within 550 ms of the first Earth frame. Reload skipped it. |
| Responsive UI | Pass in emulation | [390 × 844 Earth](review/phone-earth.jpg) and [transfer](review/phone-transfer.jpg). Chrome touch injection verified pinch and tapping. Both outputs and the undo button fit. Desktop tested at 1440 × 900. |
| Chain state | Pass | `npm.cmd run prepare:data`, `npm.cmd test`. Verified 171 linked headers, transaction roots and the pack checksum. Checked genesis exclusion, reward maturity, 171 checkpoint seeks, out-of-range requests, irregular-time test fixture and 20 exact undo cycles against a direct seek. [169](review/169.jpg), [170](review/170.jpg), [Ledger](review/ledger.jpg). |
| Source separation | Pass | Mainnet facts from Blockstream with Blockchain.com cross-checks at heights 0, 9, 169 and 170. No consensus validation or identity claims. Reference-only imagery, no simulated network observations. [Provenance](SOURCES.md). |
| Failure handling | Pass | `npm.cmd run review:recovery` verified retry after a missing pack, active Ledger during simulated graphics loss, restored WebGL and a static fallback when WebGL2 is absent. |

## Measurements

Windows, AMD Ryzen AI 7 445 with Radeon 840M, ANGLE D3D11, headless Chrome 159.0.8154.108, 1440 × 900 at device pixel ratio 1. Each row samples 120 consecutive animation frame intervals during a settled view. These are browser timings on this laptop, not GPU timer queries or a long-session benchmark.

| View | Mean fps | Median interval | 95th percentile |
| --- | ---: | ---: | ---: |
| Earth | 60.0 | 16.7 ms | 17.2 ms |
| Cosmos | 60.1 | 16.7 ms | 18.0 ms |
| Block 170 with inspector | 57.6 | 16.7 ms | 18.5 ms |

A fresh browser context received 6,268,929 bytes across 17 local responses including the 4K upgrade. The load event fired at 643 ms, first Earth render at 973 ms, archive ready at 1,040 ms and opening settled at 3,696 ms. No service worker or persistent app cache. Browser storage estimate was 0 bytes and Cache Storage had no entries. The tab uses a session flag for the opening. Browser HTTP cache and GPU allocations were not measured.

| Local disk use | Decimal MB |
| --- | ---: |
| Production build including fallback | 6.36 |
| Bundled maps, fonts, notices and data in public | 5.77 |
| Review captures outside the build | 9.63 |
| Installed dependencies | 151.43 |
| Ignored raw block inputs, measurement and optional recording helper | 4.33 |
| Whole project including Git and all of the above | ~193 |

## Remaining decisions and limits

- First creative review covers Earth and Cosmos styling, camera timing and the readability of the 50 → 10 + 40 BTC transfer alongside the separate reward.
- MIT for original code awaits owner confirmation before release. Keep asset credits and terms separate.
- Milestone B and later work remains paused. The archive ends at 170, the installation is silent and the view stays still without input. No live feed, historic geographic network layer, attribution research or price data.
- Physical phones, Safari, Firefox, multi-hour operation, screen readers, multi-monitor scaling and battery consumption remain untested.
