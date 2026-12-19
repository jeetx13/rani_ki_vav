import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist/', '.npm-cache/', '.playwright/', '.autopilot/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['*.mjs', 'scripts/*.mjs', 'vite.config.ts'],
    languageOptions: { globals: globals.node },
  },
)
