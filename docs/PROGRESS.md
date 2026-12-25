# Review A log

- Preserved all 11 supplied documents in the root commit on main. Created a private repository with the GitHub CLI.
- Installed the Vite, TypeScript and Three.js toolchain using npm. Prepared and visually checked the 2K maps and 4K detail tiers with `npm run prepare:maps`. No Blender step needed for the spherical surface.
- MIT for original code awaits owner approval before release. Asset terms are separate.
- Rebuilt 171 contiguous blocks with `npm run prepare:data`. Independently checked 0, 9, 169, 170. `npm test` covers each height, checkpoint jumps, genesis exclusion, maturity, the transfer and 20 undo cycles.
