# 星図 · Seizu

Jovan Pahal’s local, live Bitcoin observatory. Open [the running preview](http://127.0.0.1:7170/) to watch unconfirmed transactions arrive. This branch is `live-observatory`. The [published release](https://jlsp124.github.io/seizu/) still runs the earlier replay.

## Run locally

Use Node.js 24+ and npm from the repository root. On Windows PowerShell, run

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview -- --strictPort
```

Open [127.0.0.1:7170](http://127.0.0.1:7170/). Ctrl+C stops the server. For an existing build, only the preview command is needed. The dev server and preview include the small loopback endpoint that reads the node survey. A plain static file server lacks that endpoint.

The page opens two read-only public Bitcoin feeds while visible. It needs an internet connection for new activity. No node, wallet, API key or account is required. No blockchain archive is downloaded. The providers can see connections. The page writes no transaction data to files, local storage or an application database.

## Read the sky

- **Transfers** shows a recent transaction every few seconds. A blue star represents the sending address or group. Bright paths travel to green destination stars. Faint trails show other incoming reports. Star positions are illustrative.
- **Select a star or the corner notice** to hold a transfer and inspect the amounts, shortened receiving addresses, fees and each feed’s reported time. Large transfers show the top three destinations plus a group for the rest. A link opens the transaction on mempool.space.
- **The bottom counters** cover the last 30 seconds of arrivals in this tab. Each transaction counts once across both feeds. The BTC total omits fees, direct returns to an input destination and data outputs. A transfer that spends 50 BTC and returns 40 BTC directly shows one 10 BTC branch. A wallet can also use a fresh address for change, so these totals cannot establish how much changed hands. Transactions may be replaced or never confirmed.
- **Nodes** brings Earth into view. Dots are reachable node counts grouped by country or territory, with their own survey time. Select a dot or choose a country from the list. Drag, pinch, wheel or use arrows and +/− to explore. The map contains no individual node positions or sender locations.
- **H** hides the controls. Press H or Escape or tap to restore. The information button includes a drift toggle. Reduced motion is supported.

## How it works

[Two WebSocket subscriptions](src/live/feed.ts) report transactions. [The in-memory window](src/live/transfers.ts) uses integer satoshis, combines matching transaction IDs, retains up to 4,096 recent records for 30 seconds and remembers up to 12,288 IDs for 90 seconds to suppress delayed duplicates. A selected transfer remains available while its dialog is open. The displayed BTC counter is rounded to four decimal places. The details use up to eight.

Each provider has its own clock, network path and batching behavior. A missing time stays blank or marked as missing. Neither feed supplies synchronized, geographically located per-node receipts. Differences between these times cannot locate a transaction’s origin. [The country survey](tools/survey.mjs) is fetched only from Nodes, independently of transfer IDs. It uses a five-minute memory cache on loopback.

## Checks and maintenance

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local development with hot reload |
| `npm run build` | Check TypeScript and build only the live entry and its assets |
| `npm test` | Check transfer arithmetic, matching, expiry, survey handling and existing replay tests |
| `npm run review` | Run local Chrome checks with isolated test feeds against the preview on port 7170 |
| `npm run review:live` | Check both public feeds, the survey, a disconnect and recovery in Chrome |
| `npm run prepare:labels` | Rebuild the bundled static country label points from Natural Earth |
| `npm run prepare:maps` | Rebuild the already bundled Earth textures |

[Original brief](ASTRA_START.md) · [Sources and terms](docs/SOURCES.md) · [Progress and measurements](docs/PROGRESS.md)

The replay and its tests remain available on `main`. The live build excludes the historical pack. MIT is recommended for original code pending owner confirmation. Third-party assets and dependencies keep their own terms.
