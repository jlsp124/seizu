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
