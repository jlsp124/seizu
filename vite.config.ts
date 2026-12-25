import { defineConfig } from 'vite'

export default defineConfig({
  preview: { port: 7170 },
  build: {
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
