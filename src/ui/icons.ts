const paths = {
  earth: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4.6" ry="9"/><path d="M3 12H21"/>',
  cosmos:
    '<path d="M10 4Q11 13 19 14Q11 15 10 23Q9 15 1 14Q9 13 10 4ZM18 1Q18.6 5.5 23 6Q18.6 6.5 18 11Q17.4 6.5 13 6Q17.4 5.5 18 1Z"/>',
  ledger:
    '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3V21M11.5 8H16M11.5 12H16M11.5 16H15"/>',
  about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4" stroke-width="1.8"/>',
  display: '<path d="M8 4H3v5m13-5h5v5M3 15v5h5m13-5v5h-5"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8 12 3Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
  down: '<path d="m7 10 5 5 5-5"/>',
  plus: '<path d="M5 12H19M12 5V19"/>',
  minus: '<path d="M5 12H19"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  focus:
    '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="1.35"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  next: '<path d="M18 5v14M6 5l9 7-9 7Z"/>',
  prev: '<path d="M6 5v14M18 5l-9 7 9 7Z"/>',
  play: '<path d="M7 4 20 12 7 20Z" fill="currentColor"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3.5"/>',
  right: '<path d="M3 12H21m-7-7 7 7-7 7"/>',
  transfer:
    '<path d="M5 12H9Q12 12 14 8T19 4M9 12Q12 12 14 16T19 20"/><circle cx="3" cy="12" r="2"/><circle cx="20" cy="4" r="2"/><circle cx="20" cy="20" r="2"/>',
  rotate: '<path d="M4 12a8 8 0 1 1 2.3 5.7M4 5v7h7"/>',
  list: '<path d="M7 6H21M7 12H21M7 18H21M3 6h.2M3 12h.2M3 18h.2"/>',
  pointer: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 7v4"/>',
  back: '<path d="M21 12H3m7 7-7-7 7-7"/>',
  jump: '<path d="M5 19 19 5M7 5h12v12"/>',
}
export function icon(key: keyof typeof paths, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key]}</svg>`
}
