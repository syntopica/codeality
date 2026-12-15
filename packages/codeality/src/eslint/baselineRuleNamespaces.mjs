/**
 * The plugin namespaces whose rules the `@syntopica/eslint-config` presets
 * configure. A rule outside them (and outside ESLint core, which has no
 * namespace) is the project's own business, not a baseline override.
 */
export const BASELINE_RULE_NAMESPACES = new Set([
  '@typescript-eslint',
  '@next/next',
  'astro',
  'boundaries',
  'code-policy',
  'import',
  'jsx-a11y',
  'promise',
  'react',
  'react-hooks',
  'react-refresh',
  'regexp',
  'security',
  'sonarjs',
  'tailwindcss',
  'testing-library',
  'unicorn',
  'unused-imports',
  'vitest',
  'vue',
  'vuejs-accessibility',
])
