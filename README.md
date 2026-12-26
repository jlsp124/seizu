# Seizu · 星図

[Open Seizu on GitHub Pages](https://jlsp124.github.io/seizu/) · [Replay the first transfer](https://jlsp124.github.io/seizu/#first-transfer)

Jovan Pahal’s local Bitcoin observatory. Orbit a silver Earth, turn into a chart of locking scripts and replay the first 171 Bitcoin mainnet blocks. Everything needed for playback ships with the app.

[![The silver Earth in Seizu](docs/review/earth.jpg)](docs/review/interaction.webm)

[Silent interaction capture](docs/review/interaction.webm) · [Block 169](docs/review/169.jpg) · [Block 170](docs/review/170.jpg) · [Phone](docs/review/phone-transfer.jpg) · [Measurements](docs/PROGRESS.md)

## Run locally

Use Node.js 24+ and npm. In Windows PowerShell, run these from the repository root.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview
```

Open [Earth](http://127.0.0.1:7170/) or [the first transfer](http://127.0.0.1:7170/#first-transfer). If that port is busy, use the local URL Vite prints. Stop the server with Ctrl+C. To restart an existing build, run just `npm.cmd run preview`. No account, wallet, API key or Bitcoin node is needed.

The production build in `dist/` is static. You can serve it offline with `python -m http.server 7170 --bind 127.0.0.1 --directory dist`. Use HTTP on loopback so browser modules, workers and integrity checks can run. No external requests are made by the app. About includes optional external reading links.

## First review

The initial height is **169**. Choose **First transfer** to focus the reward recorded in block 9. Press **→** to apply block 170. A 50 BTC output is spent through a single transaction. The 10 BTC output uses a new locking script. The 40 BTC output uses the original script again. A separate transaction creates the 50 BTC mining reward. Press **←** to undo the block.

| Control | Action |
| --- | --- |
| Earth / Cosmos | Turn between views and retain the selected block |
| Drag, wheel or pinch | Orbit and zoom |
| Click or tap a star, or open Scripts | Inspect a script through the selected height |
| Double-click or F | Focus the selected star |
| Ledger | Read transactions in chain order and follow outputs into Cosmos |
| Space / ← / → | Play, pause or step a block |
| Speed selector | Play 1, 5 or 25 blocks per second |
| Ruler / block number | Scrub or jump by block or UTC header time |
| H / corner icon | Hide controls, labels and branding |
| Escape or tap in display mode | Restore controls |

To replay the whole range, click the block number and jump to 0, then press Space. Playback stops at 170. Playing again from the end restarts at genesis. Opening motion runs once per tab and respects reduced motion. For a still sky and surface, switch off shimmer and grain in Layers.

| Capability | Milestone A |
| --- | --- |
| History | Mainnet blocks 0–170 inclusive, 172 transactions. Header and transaction checks with four independent anchor comparisons. |
| Earth | 2004 terrain, 2016 night lights, undated composite clouds and artistic illumination. No contemporary observations projected onto 2009. |
| Cosmos | A star per exact locking script. Positions are illustrative and have no geographic or ownership meaning. |
| Ledger | Block contents, transaction IDs, input/output amounts, script inspection and linked selection. Pool attribution is unknown. |
| Later milestones | Longer history, full search and filters, bookmarks, dated node observations, live data, comparison, prices, audio and display drift remain outside this review. |

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite on loopback with hot reload |
| `npm test` | Verify the archive, reconstruction, dates, seeks and undo |
| `npm run build` | Check TypeScript and build the static app |
| `npm run preview` | Serve the production build on loopback |
| `npm run build:pages` | Build the GitHub Pages site in `.work/site/seizu/` with the `/seizu/` prefix. The `gh-pages` branch holds the published build. |
| `npm run review` | Test Chrome against the running production preview on 7170 |
| `npm run review:recovery` | Simulate missing data, graphics loss, restoration and no WebGL |
| `npm run capture` | Regenerate review stills and the optional static fallback |
| `npm run prepare:data` / `npm run prepare:maps` | Explicit network rebuilds only. Both outputs are already checked in. |

The browser checks use installed Chrome through Playwright Core. Use `CHROME_CHANNEL=msedge` with Edge if needed. The optional silent capture also needs the matching Playwright FFmpeg helper. The following PowerShell commands keep that helper inside the ignored project scratch directory.

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Get-Location) '.work\browsers'
node node_modules/playwright-core/cli.js install ffmpeg
npm.cmd run capture -- video
```

## Code and sources

- [Store](src/state.ts) · [Title](index.html) · [Archive worker](src/data/worker.ts) · [Replay](src/data/archive.ts) · [Script layout](src/data/layout.ts)
- [Shared camera](src/render/camera.ts) · [Shaders](src/render/shaders) · [Controls](src/ui/controls.ts) · [Transfer trace](src/ui/trace.ts)
- [Original brief](ASTRA_START.md) · [Credits, terms and source URLs](docs/SOURCES.md) · [Review log](docs/PROGRESS.md)

MIT is recommended for the original code, pending Jovan’s confirmation before release. No license for original code has been granted yet. Third-party assets and dependencies retain their own terms.
