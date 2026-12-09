import { readFileSync } from 'node:fs'

import { packageAssetPath } from '@/tools/packageAssetPath.js'

/** Carry the reporter with the invocation. Vitest 3 resolves file reporters inside the audited workspace. */
export const retryReporterModule = (): string =>
  `data:text/javascript;base64,${readFileSync(packageAssetPath('vitest-retries.mjs'), 'base64')}`
