import { createBaseConfig } from '@syntopica/eslint-config/base'
import { createNodeConfig } from '@syntopica/eslint-config/node'

export default [
  ...createBaseConfig({ tsconfigRootDir: import.meta.dirname }),
  ...createNodeConfig(),
  {
    // This package ships runnable `.mjs` rather than compiled TypeScript: it
    // is the first thing an adopter runs, often through `npx` before anything
    // is installed, so it cannot depend on a build step of its own. The typed
    // rules have no project to read for these files; everything that does not
    // need type information still applies.
    files: ['bin/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
    },
  },
]
