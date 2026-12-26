import { LocalArchive, parsePack } from './archive.ts'

async function read(file: string) {
  const response = await fetch(import.meta.env.BASE_URL + 'data/' + file)
  if (!response.ok) throw new Error('Cannot read ' + file)
  return response
}
async function load() {
  const manifest = await (await read('manifest.json')).json()
  if (manifest.network !== 'mainnet' || manifest.schema !== 1) throw new Error('Unsupported archive')
  const data = await (await read('early.json')).arrayBuffer()
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  if (Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('') !== manifest.sha256)
    throw new Error('Archive checksum mismatch')
  const archive = new LocalArchive(parsePack(new TextDecoder().decode(data)), manifest.hashes)
  self.postMessage({
    totals: archive.totals,
    times: archive.blocks.map((b) => b.headerTime),
    events: [...new Set(archive.payments.map((e) => e.height))],
  })
  return archive
}
let archive: Promise<LocalArchive> | undefined
self.onmessage = async ({ data: { height, id, search } }) => {
  try {
    archive ??= load()
    if (search !== undefined) {
      self.postMessage({ result: (await archive).lookup(search), id })
    } else self.postMessage({ frame: (await archive).seek(height), id })
  } catch (error) {
    archive = undefined
    self.postMessage({ error: String(error), id })
  }
}
