# Seizu · 星図

Jovan Pahal’s personal Bitcoin observatory. A small, local mainnet archive and a silver Earth share one sky. The first review covers genesis through block 170.

## Run locally

Use Node.js 24+ and npm. On Windows use `npm.cmd` in PowerShell if script execution is restricted.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Use the loopback URL printed by Vite. The build in `dist/` is static. Serve it over HTTP, for example with `python -m http.server 4173 --bind 127.0.0.1 --directory dist`. All runtime resources ship locally. No wallet, keys, account, background feed or node required.

## Project

- The original brief is in [ASTRA_START.md](ASTRA_START.md) and the nine numbered files.
- [Sources and terms](docs/SOURCES.md) cover the data and artwork. See [progress](docs/PROGRESS.md) for tested commands and resource use.
- The proposed license for original code is MIT, pending Jovan's approval before release. No license is granted for that code yet. Separate rights apply to third-party material.
