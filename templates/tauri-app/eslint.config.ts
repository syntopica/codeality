import path from 'node:path'

import { createAccessibilityConfig } from '@syntopica/eslint-config/accessibility'
import { createBaseConfig } from '@syntopica/eslint-config/base'
import { createCodeQualityConfig } from '@syntopica/eslint-config/code-quality'
import { createTailwindConfig } from '@syntopica/eslint-config/tailwind'
import { createViteReactConfig } from '@syntopica/eslint-config/vite-react'
import prettier from 'eslint-config-prettier'

// Layer order: base → framework → code-quality → accessibility → tailwind

export default [
  // Cargo and Tauri write JavaScript of their own below these.
  { ignores: ['src-tauri/target/**', 'src-tauri/gen/**'] },
  ...createBaseConfig({ tsconfigRootDir: import.meta.dirname }),
  ...createViteReactConfig(),
  ...createCodeQualityConfig(),
  ...createAccessibilityConfig(),
  ...createTailwindConfig({ cssConfigPath: './src/styles.css' }),
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    settings: {
      tailwindcss: {
        config: path.join(import.meta.dirname, 'src/styles.css'),
      },
    },
  },
  // Entry-point bootstrap files are allowed multiple top-level statements
  {
    files: ['src/main.tsx', 'src/main.ts'],
    rules: {
      'code-policy/atomic-file': 'off',
    },
  },
  // Disable formatting rules that conflict with Prettier. Must be last.
  prettier,
]
