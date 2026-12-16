import react from '@vitejs/plugin-react'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { defineConfig } from 'vite'
import { gateCopy } from './src/content/copy'
import Gate from './src/ui/Gate'

export default defineConfig({
  base: './',
  plugins: [react(), {
    name: 'prerender-gate',
    transformIndexHtml(html) {
      const gate = renderToString(createElement('main', { id: 'scroll', 'aria-label': gateCopy.title },
        createElement(Gate, { ready: false, leaving: false, onDescend: () => {} }),
      ))
      return html.replace('<div id="root"></div>', `<div id="root">${gate}</div>`)
    },
  }],
  build: {
    target: 'es2020',
    // Three's single vendor chunk is budgeted by its gzip size in PRD §14.
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three'
        },
      },
    },
  },
})
