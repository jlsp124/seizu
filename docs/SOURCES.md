# Sources and rights

## Earth

These are independent reference composites. The globe is a visualization. Its illumination is artistic and unrelated to the block timestamp. NASA does not endorse this project, Bitcoin or any other product.

- **NASA Earth Observatory** · [Blue Marble Next Generation with topography](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/), July 2004, 5400 × 2700. [Reto Stöckli, NASA Goddard Space Flight Center](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/). The shader derives water from the blue ocean channel and grades the relief in silver.
- **NASA Earth Observatory** · [Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/), grayscale 0.1°. [Joshua Stevens, with Suomi NPP VIIRS data from Miguel Román, NASA GSFC](https://science.nasa.gov/earth/earth-observatory/night-light-maps-open-up-new-applications-90008/). Rescaled for a subtle night emission layer.
- Both NASA sources are used under [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) for informational use with credit. Do not claim copyright in NASA material or imply endorsement.
- **Solar System Scope** · [Earth clouds](https://www.solarsystemscope.com/textures/), 8K composite based on NASA imagery. [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). Resampled, contrast adjusted and shaded as cloud density. No observation date is inferred.

[tools/maps.mjs](../tools/maps.mjs) lists exact download URLs. `npm run prepare:maps` resizes inputs and encodes WebP at quality 94. The checked-in copies are ready to use. Originals stay in ignored `.work/raw`. No maps are fetched from outside the app at runtime.

## Typography

Both WOFF2 files are unmodified, self-hosted and licensed under the SIL Open Font License 1.1.

- [Geist Mono Variable](https://github.com/vercel/geist-font/blob/d07fbc10040381664adb11ca590ba9402ee1914c/packages/next/dist/fonts/geist-mono/GeistMono-Variable.woff2) © 2026 The Geist Project Authors. [Notice](../public/fonts/Geist-OFL.txt).
- [Departure Mono Regular](https://github.com/rektdeckard/departure-mono/blob/75152a3f1e6dacdd248a6c397c97dbf27e33eea0/public/assets/DepartureMono-Regular.woff2) © 2022–2024 Helena Zhang. [Notice](../public/fonts/Departure-LICENSE.txt).

## Mainnet archive

Run `npm run prepare:data` only to rebuild the bundled pack. From block 170, [Blockstream Esplora](https://github.com/Blockstream/esplora/blob/master/API.md) supplies raw blocks by parent hash. The downloader waits at least 1.1 seconds between requests, backs off on failures and saves only these tiny historical records under `.work/raw`. The parser verifies each header hash and transaction Merkle root. It strips input signatures, messages and nonessential fields. [Blockchain.com](https://www.blockchain.com/explorer/api/blockchain_api) independently supplied height, hash, timestamp, transaction IDs, output amounts and scripts at 0, 9, 169 and 170. This cross-check does not validate consensus, signatures or proof of work.

These records are facts published by participants on Bitcoin mainnet. No copyright is claimed over chain facts. No explorer UI, commentary, attribution labels or API response dumps are redistributed. See [manifest](../public/data/manifest.json) for sources, times, checksum and hashes. The parser is intentionally limited to this range.

The replay groups exact pay-to-public-key scripts and uses integer satoshis. Genesis is recorded and excluded from the spendable set. A reward created at height h can be spent in block h + 100. The 40 BTC output in transaction f4184fc5… uses the original locking script. This alone gives no identity or intent. [Bitcoin developer guide](https://developer.bitcoin.org/devguide/transactions.html).

## Rendering and review material

- [Three.js r188](https://github.com/mrdoob/three.js/tree/r188), three.js authors, bundled by Vite. [MIT notice](../public/three-license.txt). The original mark, line icons, GLSL, deterministic decorative sky and layout were created for this project.
- [Review stills and video](review/) contain the Earth imagery and fonts credited above. The static reference fallback is a WebP downsample of the clean Earth still. These media retain the underlying asset terms. The recording is silent.
