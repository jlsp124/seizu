import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { source } from './source.mjs'
import { mkdirSync } from 'node:fs'

const nasa = 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/'
const maps = {
  earth: nasa + 'bmng/bmng-topography/july/world.topo.200407.3x5400x2700.jpg',
  lights: nasa + 'imagerecords/144000/144897/BlackMarble_2016_01deg_gray.jpg',
  clouds: 'https://www.solarsystemscope.com/textures/download/8k_earth_clouds.jpg',
}
mkdirSync('public/maps', { recursive: true })
for (const [name, url] of Object.entries(maps)) {
  const input = await source(url, name + '.jpg', 18_000_000)
  console.log(name, createHash('sha256').update(input).digest('hex'))
  for (const width of name === 'lights' ? [2048] : [2048, 4096]) {
    const file = 'public/maps/' + name + width + '.webp'
    const out = await sharp(input).resize(width).webp({ quality: 94, effort: 5 }).toFile(file)
    console.log(file, out.size)
  }
}
