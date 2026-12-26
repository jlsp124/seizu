import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { countrySurvey, areaSurvey } from './survey.mjs'

// Pages serves static files. Keep only the same two aggregate objects that the
// local preview exposes. If a refresh fails, do not publish a partial pair.
const root = process.argv[2]
if (!root) throw Error('Supply the Pages output directory')
const [survey, areas] = await Promise.all([countrySurvey(), areaSurvey()])
const snapshot = { ...survey, live: false }
await Promise.all([
  writeFile(join(root, 'node-survey.json'), JSON.stringify(snapshot) + '\n'),
  writeFile(join(root, 'areas.json'), JSON.stringify(areas) + '\n'),
  writeFile(join(root, '.nojekyll'), ''),
])
console.log(
  new Date(survey.at).toISOString(),
  snapshot.regions.length,
  'countries and territories,',
  areas.places.length,
  'coarse areas',
)
