import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { attachSurvey } from './tools/survey.mjs'

import { attachHistory } from './tools/history.mjs'
function local(server) {
  attachSurvey(server)
  attachHistory(server)
}

export default defineConfig({
  preview: { port: 7170 },
  plugins: [
    {
      name: 'local-seizu',
      configureServer: local,
      configurePreviewServer: local,
      generateBundle() {
        // Exclude the paused replay pack, including all historical transactions.
        const files = [
          'mark.svg',
          'three-license.txt',
          'fonts/geist-mono-latin.woff2',
          'fonts/Geist-OFL.txt',
          'fonts/seizu.woff2',
          'fonts/NotoSerifJP-OFL.txt',
          'maps/earth2048.webp',
          'maps/earth4096.webp',
          'maps/lights2048.webp',
        ]
        for (const fileName of files)
          this.emitFile({ type: 'asset', fileName, source: readFileSync('public/' + fileName) })
      },
    },
  ],
  build: {
    copyPublicDir: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three\.core\.js/ },
            { name: 'webgl', test: /three\.module\.js/ },
          ],
        },
      },
    },
  },
})
