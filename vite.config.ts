import react from '@vitejs/plugin-react'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { defineConfig } from 'vite'
import { visualizer } from 'rollup-plugin-visualizer'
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
  }, {
    name: 'inline-entry-style',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const html = bundle['index.html']
        if (html?.type !== 'asset' || typeof html.source !== 'string') return
        const link = /<link rel="stylesheet"[^>]*href="\.\/([^"]+\.css)"[^>]*>/
        const filename = html.source.match(link)?.[1]
        if (!filename) return
        const style = bundle[filename]
        if (style?.type !== 'asset' || typeof style.source !== 'string') return
        // Font URLs were relative to the CSS asset; the inlined stylesheet is relative to index.html.
        const directory = filename.slice(0, filename.lastIndexOf('/') + 1)
        const css = style.source.replace(/url\(\.\/([^)]*)\)/g, `url(./${directory}$1)`)
        html.source = html.source.replace(link, () => `<style>${css}</style>`)
        if (!Object.values(bundle).some((item) => item.type === 'chunk' && item.code.includes(filename))) {
          delete bundle[filename]
        }
      },
    },
  }, visualizer({ filename: 'docs/review/phase-8/bundle.html', gzipSize: true, template: 'treemap' })],
  build: {
    target: 'es2020',
    sourcemap: false,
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
