import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const skip = (ref) => !ref || /^(?:data:|https?:|mailto:|#)/.test(ref)

function clean(ref) {
  return ref.split(/[?#]/, 1)[0]
}

export async function checkDistAssets(distDir = resolve(process.cwd(), 'dist')) {
  const checked = new Set()
  const missing = []

  const verify = (source, rawRef, baseDir) => {
    const ref = clean(rawRef.trim())
    if (skip(ref)) return
    const target = ref.startsWith('/') ? resolve(distDir, ref.slice(1)) : resolve(baseDir, ref)
    checked.add(`${source} -> ${ref}`)
    if (!existsSync(target)) missing.push({ source, ref, expected: target })
  }

  const indexPath = resolve(distDir, 'index.html')
  const html = await readFile(indexPath, 'utf8')
  for (const [, ref] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    verify('index.html', ref, distDir)
  }
  for (const [, raw] of html.matchAll(/url\(([^)]+)\)/g)) {
    verify('index.html', raw.replace(/^['"]|['"]$/g, ''), distDir)
  }

  const assetsDir = resolve(distDir, 'assets')
  const files = await readdir(assetsDir)
  for (const name of files) {
    const full = resolve(assetsDir, name)
    if (name.endsWith('.js')) {
      const code = await readFile(full, 'utf8')
      for (const [, ref] of code.matchAll(/["'](assets\/[^"'`\s]+)["']/g)) {
        verify(`assets/${name}`, ref, distDir)
      }
      for (const [, ref] of code.matchAll(/["'](\.\/[^"'`\s]+\.(?:js|css|woff2?|png|svg|webp))["']/g)) {
        verify(`assets/${name}`, ref, dirname(full))
      }
      for (const [, ref] of code.matchAll(/import\(\s*["'](\.\/[^"'`\s]+)["']\s*\)/g)) {
        verify(`assets/${name}`, ref, dirname(full))
      }
      for (const [, ref] of code.matchAll(/new URL\(\s*["']([^"'`\s]+)["']\s*,\s*import\.meta\.url\s*\)/g)) {
        verify(`assets/${name}`, ref, dirname(full))
      }
    } else if (name.endsWith('.css')) {
      const css = await readFile(full, 'utf8')
      for (const [, raw] of css.matchAll(/url\(([^)]+)\)/g)) {
        verify(`assets/${name}`, raw.replace(/^['"]|['"]$/g, ''), dirname(full))
      }
    }
  }

  return { count: checked.size, missing }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await checkDistAssets()
  console.log(JSON.stringify(result, null, 2))
  if (result.missing.length) process.exitCode = 1
}
