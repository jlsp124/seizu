# Sources and rights

## Earth

These are independent reference composites. The globe is a visualization. Its illumination is artistic and unrelated to the block timestamp. NASA does not endorse this project, Bitcoin or any other product.

- **NASA Earth Observatory** · [Blue Marble Next Generation with topography](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/), July 2004, 5400 × 2700. [Reto Stöckli, NASA Goddard Space Flight Center](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/). The shader derives water from the blue ocean channel and grades the relief in muted blues and greens.
- **NASA Earth Observatory** · [Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/), grayscale 0.1°. [Joshua Stevens, with Suomi NPP VIIRS data from Miguel Román, NASA GSFC](https://science.nasa.gov/earth/earth-observatory/night-light-maps-open-up-new-applications-90008/). Rescaled for a subtle night emission layer.
- Both NASA sources are used under [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) for informational use with credit. Do not claim copyright in NASA material or imply endorsement.
- Earlier review only, removed from the current app. **Solar System Scope** · [Earth clouds](https://www.solarsystemscope.com/textures/), 8K composite based on NASA imagery. [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). Resampled, contrast adjusted and shaded as cloud density. No observation date is inferred.

[tools/maps.mjs](../tools/maps.mjs) lists exact download URLs. `npm run prepare:maps` resizes inputs and encodes WebP at quality 94. The checked-in copies are ready to use. Originals stay in ignored `.work/raw`. No maps are fetched from outside the app at runtime.

## Typography

All three WOFF2 files are unmodified, self-hosted and licensed under the SIL Open Font License 1.1.

- [Geist Mono Variable](https://github.com/vercel/geist-font/blob/d07fbc10040381664adb11ca590ba9402ee1914c/packages/next/dist/fonts/geist-mono/GeistMono-Variable.woff2) © 2026 The Geist Project Authors. [Notice](../public/fonts/Geist-OFL.txt).
- Previously bundled for replay only. [Departure Mono Regular](https://github.com/rektdeckard/departure-mono/blob/75152a3f1e6dacdd248a6c397c97dbf27e33eea0/public/assets/DepartureMono-Regular.woff2) © 2022–2024 Helena Zhang. [Notice](../public/fonts/Departure-LICENSE.txt).

- [Noto Serif JP 600](https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@600&text=%E6%98%9F%E5%9B%B3&display=swap) © 2012 Google Inc. [Two-glyph 星図 subset](https://fonts.gstatic.com/l/font?kit=xn71YHs72GKoTvER4Gn3b5eMRtWGkp6o7MjQ2bzvPebFOLFUWrtzP-s&skey=311bf6d07cd0b6c8&v=v34) served by Google Fonts, copied locally without edits. [Notice](../public/fonts/NotoSerifJP-OFL.txt).

## Live transfer view

This local branch reads two public feeds while visible. [Blockchain.com](https://www.blockchain.com/explorer/api/api_websocket) reports unconfirmed transactions at `wss://ws.blockchain.info/inv` via `unconfirmed_sub`. [mempool.space](https://mempool.space/docs/api/websocket) reports new transactions via `track-mempool` and block updates at `wss://mempool.space/api/v1/ws`. See the [provider’s WebSocket handler](https://github.com/mempool/mempool/blob/master/backend/src/api/websocket-handler.ts). The block counter also checks [the tip height](https://mempool.space/docs/api/rest) on entry and every two minutes.

The two timestamps are the feeds’ UTC `time` and `firstSeen` fields, rounded by their publishers to seconds. Timing includes propagation, provider behavior and clock error. No observer locations are supplied. [Bitcoin’s privacy guidance](https://bitcoin.org/en/protect-your-privacy) explains how participants relay one another’s transactions. The geographic source of a payment cannot be inferred here. The activity chart counts distinct arrivals in this browser over the last 30 seconds. A transaction seen by both sources counts once. Fees, data outputs and change returning to an identical input destination are excluded from the BTC counter. Other change is indistinguishable. Do not interpret the counter as economic volume.

These are transient public ledger facts. The app uses no key, account or paid service. No feed excerpts, identity labels, raw scripts or individual network addresses are republished as a dataset. Providers can see the connection. The [local survey endpoint](../tools/survey.mjs) requests only BTC Nodes' public home feed when Nodes opens. It exposes country counts and the observation date to the page, holds its response in memory for five minutes and never joins it with transaction IDs. [Label preparation](../tools/labels.mjs) uses the Natural Earth data below.

## Reachable nodes

[BTC Nodes](https://btcnodes.io/), Rodrigo Martínez, [public aggregate feed](https://btcnodes.io/api/home). The earlier replay’s 25 December 2026 23:24:25 UTC snapshot reported 23,624 reachable nodes. 6,865 had a country or territory across 96 regions. The remaining 16,759 have no country attribution here. A reachable computer can serve many wallets or none. The survey cannot see every node. The app contains aggregate facts with source and time. No explorer content, address lists, IPs or private observations are republished. The [software license](https://github.com/brunneis/btcnodes) applies to their code. No separate license is asserted over their database.

[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) contributors, public domain. [Preparation](../tools/nodes.mjs) reads 1:50m admin 0 country and map unit label points from [a pinned revision](https://github.com/nvkelso/natural-earth-vector/tree/ca96624a56bd078437bca8184e78163e5039ad19/geojson), rounds to two decimals and joins by country code. These coordinates position symbols on a map. No node coordinates or historical coverage are implied. The live app fetches current surveys independently. The earlier `main` branch uses `npm run prepare:nodes` for its static snapshot. Review the date, counts and source terms before publishing.

## Bitcoin archive on the replay branch

Run `npm run prepare:data` only to rebuild the bundled pack. Starting at 999, the reader follows parent hashes to genesis. [Blockstream Esplora](https://github.com/Blockstream/esplora/blob/master/API.md) supplied heights 306–999 and 0–170. [mempool.space](https://mempool.space/docs/api/rest) supplied 171–305. The downloader now waits 1.5 seconds between cache misses, backs off on failures and saves only this small range under `.work/raw`. The parser verifies each header hash and transaction Merkle root. It strips input signatures, messages and nonessential fields. [Blockchain.com](https://www.blockchain.com/explorer/api/blockchain_api) independently supplied height, hash, timestamp, transaction IDs, output amounts and scripts at 0, 9, 169, 170, 546 and 999. This cross-check does not validate consensus, signatures or proof of work.

These records are facts published by participants on Bitcoin mainnet. No copyright is claimed over chain facts. No explorer UI, commentary, attribution labels or API response dumps are redistributed. See [manifest](../public/data/manifest.json) for sources, times, checksum and hashes. The parser is intentionally limited to this range.

The replay groups identical locking scripts, including both pay-to-public-key and pay-to-public-key-hash and uses integer satoshis. Genesis is recorded and excluded from the spendable set. A reward created at height h can be spent in block h + 100. The 40 BTC output in transaction f4184fc5… uses the original locking script. This alone gives no identity or intent. [Bitcoin developer guide](https://developer.bitcoin.org/devguide/transactions.html).

## Earlier replay’s opt-in feed

Opting in reads [mempool.space](https://mempool.space/docs/api/rest) at `/api/blocks` and `/api/mempool/recent` every 15 seconds with credentials and referrer omitted. The provider can see your connection. This is one global observation point. A column is the distinct transaction IDs in samples received in the trailing 30 seconds, capped by the samples available. It is not a rate for the whole network. Samples are ephemeral, never saved or mixed into the historical archive. No credentials or paid service are required.

## Rendering and review material

- [Three.js r188](https://github.com/mrdoob/three.js/tree/r188), three.js authors, bundled by Vite. [MIT notice](../public/three-license.txt). The original mark, line icons, GLSL, deterministic decorative sky and layout were created for this project.
- [Review stills and video](review/) contain the Earth imagery and fonts credited above. The static reference fallback is a WebP downsample of the clean Earth still. These media retain the underlying asset terms. The recording is silent.
