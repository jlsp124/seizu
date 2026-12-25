import { BTC } from '../data/archive.ts'
export const amount = (value: bigint) =>
  String(value / BTC) +
  (value % BTC ? '.' + (value % BTC).toString().padStart(8, '0').replace(/0+$/, '') : '') +
  ' BTC'
export const short = (hex: string) => hex.slice(0, 8) + '…' + hex.slice(-6)
export const date = (time: number) =>
  new Date(time * 1000).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
export const utc = (time: number) => new Date(time * 1000).toISOString().slice(11, 19) + ' UTC'
export const escapeHTML = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const iso = (time: number) => new Date(time * 1000).toISOString().slice(0, 19)
