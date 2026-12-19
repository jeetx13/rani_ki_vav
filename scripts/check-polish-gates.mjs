import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const directory = process.argv[2] ?? 'docs/review/polish/pol1/attempt-1'
const report = JSON.parse(await readFile(join(directory, 'contrast.json'), 'utf8'))
const states = ['gate', 'hud-0', 'hud-0.2', 'hud-0.45', 'hud-0.7', 'hud-0.9', 'niche', 'closing', 'share', 'sources', 'about', 'reading']
const sizes = ['320x700', '360x740', '390x844', '430x932', '768x1024', '1024x768', '1440x900', '1920x1080', '844x390']
const failures = []

for (const viewport of sizes) {
  for (const state of states) {
    if (!report.some(entry => entry.viewport === viewport && entry.state === state)) failures.push({ gate: 'G8', viewport, state, issue: 'Missing state capture' })
  }
}
for (const entry of report) {
  const { viewport, state } = entry
  const add = (gate, issue, details) => failures.push({ gate, viewport, state, issue, details })
  for (const text of entry.text) {
    if (text.pass === false || text.unmeasured) add('G3', text.unmeasured ? 'Unmeasured visible text' : 'Insufficient contrast', text)
  }
  if (entry.cls > .02) add('G5', 'CLS exceeds 0.02', entry.cls)
  if (entry.overflow > 0) add('G5', 'Horizontal overflow', entry.overflow)
  for (const target of entry.targets) {
    if (target.width < 44 || target.height < 44) add('G6', 'Target under 44 px', target)
  }
  if (['390x844', '1440x900'].includes(viewport)) {
    if (!entry.axe) add('G6', 'Missing axe audit')
    else for (const violation of entry.axe.violations) add('G6', violation.id, violation.nodes)
  }
  if (entry.glass.length) add('G7', 'Backdrop filter visible', entry.glass)
}

const summary = { captures: report.length, measuredTextRuns: report.reduce((sum, state) => sum + state.text.length, 0),
  maxCLS: Math.max(...report.map(state => state.cls)), failures }
await writeFile(join(directory, 'ui-gates.json'), JSON.stringify(summary, null, 2) + '\n')
console.log(JSON.stringify({ ...summary, failures: failures.slice(0, 20), failureCount: failures.length }, null, 2))
if (failures.length) process.exitCode = 1
