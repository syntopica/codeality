import { expect } from 'vitest'
import * as matchers from 'vitest-axe/matchers'

expect.extend(matchers)

// One node project, with DOM files opting in per file through
// `// @vitest-environment nuxt`. Setup runs inside each file's environment, so
// only files that have a DOM load the DOM matchers; server tests skip them.
if (typeof document !== 'undefined')
  await import('@testing-library/jest-dom/vitest')
