# 星図 · Seizu

[Open Seizu](https://jlsp124.github.io/seizu/) to watch live Bitcoin activity, inspect individual transactions and explore how the network has changed since 2009. Built by Jovan Pahal.

## Run locally

Use Node.js 24+ and npm from the repository root. On Windows PowerShell, run

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview -- --strictPort
```

Open [127.0.0.1:7170](http://127.0.0.1:7170/). Ctrl+C stops the server. For an existing build, only the preview command is needed. The dev server and preview include loopback endpoints for node counts and history. These routes require the local server.

The page opens two read-only public transaction feeds and a Coinbase price feed while visible. It needs an internet connection for new activity. No node, wallet, API key or account is required. No blockchain archive is downloaded. The providers can see connections. The page writes no transaction data to files, local storage or an application database.

## Read the sky

- **Mempool** opens on new, unconfirmed Bitcoin transactions. Each glowing point represents one transaction observed in this tab. The newest are at the right. Each step up the full vertical scale means ten times as much BTC, with a ceiling at 10 BTC and a floor at one satoshi. Faint background stars are scenery. Two transactions with the same arrival time and amount may overlap.
- **Select a star** to see the amount, fee, shortened receiving addresses and the times each provider reported. The upper-right figure follows the selected star or highlights a recent arrival. Select **Arrivals** to browse up to 100 recent transactions by keyboard or touch. A link on the details panel opens the current public record on mempool.space.
- **Color** shows the transaction fee rate in satoshis per virtual byte. Blue is below 1, mint is 1 to under 5, gold is 5 or above. Grey means no virtual size has been reported. Select **Waiting** or **Next block fee** for the queue and time estimates. Select the latest block for recent blocks. The ticker shows the latest Coinbase BTC–USD trade and rolling 24-hour change.
- **30s** and **5m** count distinct arrivals since this tab became active, up to the selected duration. The horizontal axis expands while the window fills. The waiting count comes from mempool.space’s entire queue and can differ from another node’s count.
- **1h through 1y** open the size of the waiting line at past times. **All** opens daily confirmed transaction counts from January 3, 2009 and daily BTC prices where available. Switch between **Waiting** and **Confirmed** on the chart. The earliest waiting samples are from December 2016. Daily counts start at a seven-day view. Each history view is a snapshot as of its latest sample. Select a range again to refresh.
- **Explore history** by dragging, moving the mouse, choosing a date, or pressing Left, Right, Home or End. Scroll over a point to narrow or widen the window. Double-click to reset. Daily counts can be added together. Waiting samples describe the size of the queue and are never added together as transfers.
- **Nodes** shows a dated BTC Nodes snapshot on GitHub Pages. A refresh runs every 30 minutes when GitHub Actions and the source are available. The local app checks every minute while the globe is visible. Search a country or select a green marker for its rank, count, share of mapped nodes and change after refresh. Drag to rotate. Wheel, pinch or use +/− to zoom. Double-click or Escape to reset. Blue areas at closer zoom show approximate concentrations from a separate, bounded sample. No individual network addresses appear.
- **H** or the frame icon starts cinematic mode. Live mode follows a transaction and its destination amounts, history sweeps across the chosen period, and the globe tours countries. H, Escape or a tap on the sky restores controls. Reduced motion suppresses animated journeys and tours.

## How it works

[The feed manager](src/live/feed.ts) connects to two transaction feeds and a [price ticker](src/live/price.ts). [The in-memory window](src/live/transfers.ts) uses integer satoshis, merges duplicate transaction IDs across both sources and retains up to 8,192 records over five minutes. It starts fresh when the page resumes. A selected transaction stays available in its open dialog. The BTC counter rounds to four decimal places. The details show up to eight.

The BTC figure excludes fees, data outputs and returns to the same input address. A transaction spending 50 BTC with 40 returning to that same address displays 10 BTC. New change addresses may also belong to the sender, so this is an estimate of transfers to different destinations. Arrivals may later be dropped or replaced. A large transaction shows the three largest destinations and groups the rest when there are more than four.

[The local history route](tools/history.mjs) fetches only requested aggregate series. [The globe route](tools/survey.mjs) keeps the country count separate from the filtered regional sample and shows when the data was checked. The providers do not supply geographically located transaction receipts. Their clocks, relays and reporting delays cannot establish the sender's location.

## GitHub Pages

`npm run build:pages` builds for `/seizu/` under `.work/pages/seizu`. The browser connects directly to the live feeds and requests history from the data providers on demand. BTC Nodes requires a server-side request. The build prepares two small JSON files containing country totals and coarse area counts. Open the map to see the observation time in UTC.

The `gh-pages` branch holds the tested static release and a copy of [the node refresh workflow](.github/workflows/node-map.yml). The schedule on `main` dispatches the job on `gh-pages`, the branch authorized to publish. The job uses only standard public repository runners. It refreshes the two aggregate files in a temporary copy of that release and deploys it without committing snapshots to the Git history. Failed refreshes leave the previous deployment available. Scheduling and CDN caching can delay updates.

## Checks and maintenance

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local development with hot reload |
| `npm run build` | Check TypeScript and build only the live entry and its assets |
| `npm test` | Check transfer arithmetic, matching, expiry, survey handling and existing replay tests |
| `npm run review` | Run local Chrome checks with isolated test feeds against the preview on port 7170 |
| `npm run review:live` | Check real transactions, prices, both history sources, the globe and offline recovery in Chrome |
| `npm run prepare:labels` | Rebuild the bundled static country label points from Natural Earth |
| `npm run prepare:maps` | Rebuild the already bundled Earth textures |

[Original brief](ASTRA_START.md) · [Sources and terms](docs/SOURCES.md) · [Progress and measurements](docs/PROGRESS.md)

The replay and its tests remain available on `main`. The live build excludes the historical pack. MIT is recommended for original code pending owner confirmation. Third-party assets and dependencies keep their own terms.
