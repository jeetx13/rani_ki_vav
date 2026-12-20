import { execFileSync } from 'node:child_process'
import { expect, it } from 'vitest'

it('uses the shared UI colour, type, space and motion tokens', () => {
  expect(() => execFileSync(process.execPath, ['scripts/check-tokens.mjs'], {
    encoding: 'utf8',
    stdio: 'pipe',
  })).not.toThrow()
}, 20_000)
