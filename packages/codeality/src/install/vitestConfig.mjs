import { COVERAGE_THRESHOLDS_BLOCK } from '../conformance/coverageThresholdsBlock.mjs'

/**
 * The Vitest config of an adopted project that has none. It holds no layout of
 * a template, and its thresholds ratchet from zero, so the first run is green.
 * `slowTests` adds the reporter of @syntopica/test-quality.
 */
export function vitestConfig(slowTests) {
  const imports = slowTests ? 'configDefaults, defineConfig' : 'defineConfig'
  const reporters = slowTests
    ? `    reporters: [
      ...configDefaults.reporters,
      '@syntopica/test-quality/slow-tests',
    ],
`
    : ''
  return `import { ${imports} } from 'vitest/config'

export default defineConfig({
  test: {
${reporters}    coverage: {
${COVERAGE_THRESHOLDS_BLOCK}    },
  },
})
`
}
