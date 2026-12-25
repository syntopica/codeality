import { readFileSync } from 'node:fs'

import { packageFilePath } from '@/tools/packageFilePath.js'

/** The built slow-test reporter, carried with the invocation like the retry one. */
export const slowTestReporterModule = (): string =>
  `data:text/javascript;base64,${readFileSync(packageFilePath('dist/slow-tests.js'), 'base64')}`
