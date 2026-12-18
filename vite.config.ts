import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'math', test: /[\\/]katex[\\/]/ },
            { name: 'react', test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    {
      name: 'kilas-offline',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const worker = readFileSync(new URL('./src/app/offline.js', import.meta.url), 'utf8')
        const assets = Object.keys(bundle).filter(name => /\.(js|css|woff2|wav)$/.test(name))
        const files = JSON.stringify(['/index.html', '/kilas.svg', ...assets.map(name => '/' + name)])
        const version = createHash('sha256').update(files + worker).digest('hex').slice(0, 16)
        this.emitFile({ type: 'asset', fileName: 'sw.js',
          source: worker.replace('const files = __FILES__', 'const files = ' + files).replace('__VERSION__', version) })
      },
    },
  ],
})
