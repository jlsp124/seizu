# 03 TECHNICAL ARCHITECTURE

## Small local build
Prefer TypeScript, Vite, Three.js WebGL2, custom GLSL and accessible DOM controls. One canvas and one animation loop. Use CSS or a small tween function for transitions. No mandatory backend. Keep rendering, camera, data, UI and tests in separate modules. Use the existing package manager and commit a lockfile. Supply development, production build, preview and test commands in README. Provide a simple local HTTP launch path. Do not assume opening HTML in an iPhone file preview runs scripts.

One store owns view, selectedHeight, mode, playbackRate, selection, filters, camera per view, layer date, quality and motion/audio preferences. A height change loads a complete frame atomically. Cancel stale requests on rapid seeks. Restore the prior frame on failure. Preserve view state when opening Ledger. Run parsing, indexing and layout preparation off the render thread. Use instanced geometry and precomputed star positions. Release textures and listeners on teardown.

## Providers
LocalArchive serves manifest, block, transaction, frame and checkpoint data. SnapshotProvider supplies dated aggregate regions. Optional read-only live feed supplies tip and observed transaction counts. Each has health, coverage, source and freshness. A future local Bitcoin Core adapter can implement the same contract. No node required. A single public feed cannot supply multi-city arrival measurements. Only enable that layer with genuinely distinct, synchronized observers.

## Proposed laptop budgets
Aim for ≤25 MB first download, ≤100 MB bundled assets and data, ≤100 MB runtime cache excluding build dependencies. Report dependency footprint separately. Start with a 2K texture, lazy-load 4K if useful. No global tiles, full chain, database server or automatic archive downloads. Evict unused chunks by least recent use. Offer clear cache and show size. Aim for 60 fps, degrade to stable 30 by lowering pixel ratio, particles and post effects. Pause hidden tabs. Handle WebGL loss with restore or a usable Ledger and static overview. Measure on the available hardware and name it.
