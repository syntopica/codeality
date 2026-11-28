import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** A fresh empty directory under the system temp directory. */
export const makeScratchDirectory = (prefix: string): string =>
  mkdtempSync(join(tmpdir(), prefix))
