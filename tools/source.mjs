// Only used by the explicit preparation commands. Keep raw inputs outside Git.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'

export async function source(url, name, maxBytes, gap = 0) {
  const path = '.work/raw/' + name
  if (!/^[\w.-]+$/.test(name)) throw new Error('Invalid source name')
  mkdirSync('.work/raw', { recursive: true })
  if (existsSync(path)) return readFileSync(path)
  for (let pass = 0; pass < 5; pass++) {
    await wait(gap)
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(60000) })
      if (!response.ok) {
        if (response.status === 429)
          await wait(Math.max(60, Number(response.headers.get('Retry-After')) || 0) * 1000)
        throw new Error(url + ' ' + response.status)
      }
      const chunks = []
      let size = 0
      for await (const chunk of response.body) {
        size += chunk.length
        if (size > maxBytes) throw new Error('Oversized response: ' + url)
        chunks.push(chunk)
      }
      const data = Buffer.concat(chunks)
      writeFileSync(path, data)
      return data
    } catch (error) {
      if (pass === 4) throw error
      console.warn(error.message, error.cause?.message ?? '')
      await wait(2000 * 2 ** pass)
    }
  }
}
