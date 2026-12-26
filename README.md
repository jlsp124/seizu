# Seizu · 星図

[Open Seizu on GitHub Pages](https://jlsp124.github.io/seizu/) · [Replay the first transfer](https://jlsp124.github.io/seizu/#first-transfer)

Jovan Pahal’s local Bitcoin observatory. Watch newly mined bitcoin arrive, follow payments from one star to the next and explore a dated map of Bitcoin nodes. The first 1,000 blocks ship with the app.

[![Earth and Bitcoin nodes in Seizu](docs/review/earth.jpg)](docs/review/interaction.webm)

[Silent interaction capture](docs/review/interaction.webm) · [Block 169](docs/review/169.jpg) · [Block 170](docs/review/170.jpg) · [Phone](docs/review/phone-transfer.jpg) · [Measurements](docs/PROGRESS.md)

## Run locally

Use Node.js 24+ and npm. In Windows PowerShell, run these from the repository root.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview
```

Open [Earth](http://127.0.0.1:7170/) or [the first transfer](http://127.0.0.1:7170/#first-transfer). If that port is busy, use the local URL Vite prints. Stop the server with Ctrl+C. To restart an existing build, run just `npm.cmd run preview`. No account, wallet, API key or Bitcoin node is needed.

The production build in `dist/` is static. You can serve it offline with `python -m http.server 7170 --bind 127.0.0.1 --directory dist`. Use HTTP on loopback so browser modules, workers and integrity checks can run. The replay runs offline. Live is opt-in and contacts mempool.space. About includes external reading links.

## Follow a payment

Open [the first transfer](https://jlsp124.github.io/seizu/#first-transfer) and choose **Watch 10 BTC move**. A miner earned 50 BTC in block 9. At block 170 the whole reward goes into one payment. The straight branch carries 10 BTC to a new star. The curve carries 40 BTC back to the original star as change. A separate 50 BTC reward appears for mining block 170. Press **←** to undo the payment. **First transfer** in the footer plays the sequence from either view.

A bright star is one destination where bitcoin arrived. A wallet can receive bitcoin at several destinations. The data cannot identify the wallet owner. The background sky is decorative. Green rings highlight recent activity. Each diamond along a path is a transaction. If multiple amounts go in, the diagram combines them before showing where the money goes.

Earth shows a separate observation of the network on 25 December 2026. The green dots show counts by country or territory. Click one to see the breakdown. A node is a computer that checks and shares Bitcoin data. Its country tells us nothing about the location of a particular payment. During replay, the orbit tracks 100 blocks per revolution.

| Control | Action |
| --- | --- |
| Earth / Cosmos | Turn between views and retain the current block |
| Drag, wheel or pinch | Orbit and zoom |
| Select a star or open Stars | See its balance and history through the current block |
| Double-click or F | Focus a star |
| Ledger | Find a block or transaction, inspect amounts and watch individual payments |
| Space / ← / → | Play, pause or step a block |
| Speed | Play 1, 5 or 25 blocks per second |
| All blocks | Switch to a month, day or 25-block window and page through time |
| Timeline | Drag to preview and release to seek. Diamonds mark payments, numbers zoom into groups and blue marks indicate saved blocks. |
| Block number | Jump by height or UTC, browse days, save locally or compare two blocks |
| Layers | Adjust the map, turn on display drift or filter stars |
| Live / Replay | Check the latest block and recent unconfirmed transactions, then return to the historical cursor |
| H / corner icon | Hide controls, labels and branding |
| Escape or tap in display mode | Restore controls |

Click the block number, choose **Genesis**, then press Space to play everything. Playback stops at 999. Playing again from the end restarts at genesis. For a series of payments from the original star, follow blocks 170, 181, 182, 183 and 248. Opening motion runs once per tab and respects reduced motion.

## Coverage

| Feature | Available now |
| --- | --- |
| Replay | 3–19 January 2009, blocks 0–999, 1,019 transactions including 19 payments. Six blocks cross-checked independently. |
| Earth | 2004 terrain, 2016 night lights, artistic illumination and dated country counts for 6,865 nodes. Another 16,759 have no country in this snapshot. |
| Cosmos | 1,017 distinct destinations by block 999. Exact locking scripts define the grouping. Positions are illustrative. No ownership or geographic attribution. |
| Ledger | Search by block height, block hash, transaction ID or exact destination script. Compare circulation, destination and payment counts in the block menu. |
| Live | One public feed checked every 15 seconds. A recent sample and last observation time stay visible when disconnected. |
| Limits | No 15-year archive, historical node locations, mining attribution, price series or cleared audio. The app is silent. |

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite on loopback with hot reload |
| `npm test` | Check reconstruction, seeks, undo, filters, timeline, countries and live responses |
| `npm run build` | Check TypeScript and build the static app |
| `npm run preview` | Serve the production build on loopback |
| `npm run build:pages` | Build the GitHub Pages site in `.work/site/seizu/` with the `/seizu/` prefix. The `gh-pages` branch holds the published build. |
| `npm run review` | Test Chrome against the running production preview on 7170 |
| `npm run review:features` | Check timeline navigation, bookmarks, comparison, filters, rapid seeks and Ledger search. Append `-- --live` for an explicit external feed and recovery test. |
| `npm run review:display` | Simulate slow frames and a hidden tab, then check the heap over a minute of drift |
| `npm run review:recovery` | Simulate missing data, graphics loss, restoration and no WebGL |
| `npm run capture` | Regenerate review stills and the optional static fallback |
| `npm run prepare:data` / `npm run prepare:maps` / `npm run prepare:nodes` | Explicit network rebuilds only. All outputs are already checked in. |

The browser checks use installed Chrome through Playwright Core. Use `CHROME_CHANNEL=msedge` with Edge if needed. The optional silent capture also needs the matching Playwright FFmpeg helper. The following PowerShell commands keep that helper inside the ignored project scratch directory.

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Get-Location) '.work\browsers'
node node_modules/playwright-core/cli.js install ffmpeg
npm.cmd run capture -- video
```

## Code and sources

- [Store](src/state.ts) · [Title](index.html) · [Archive worker](src/data/worker.ts) · [Replay](src/data/archive.ts) · [Star layout](src/data/layout.ts)
- [Shared camera](src/render/camera.ts) · [Shaders](src/render/shaders) · [Controls](src/ui/controls.ts) · [Transfer trace](src/ui/trace.ts)
- [Original brief](ASTRA_START.md) · [Credits, terms and source URLs](docs/SOURCES.md) · [Review log](docs/PROGRESS.md)

MIT is recommended for the original code, pending Jovan’s confirmation before release. No license for original code has been granted yet. Third-party assets and dependencies retain their own terms.
