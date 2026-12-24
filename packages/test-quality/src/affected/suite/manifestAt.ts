import { join } from 'node:path'

import { textOf } from '@/affected/suite/textOf.js'
import type { FileReader } from '@/model/FileReader.js'

/** The `package.json` in a directory, or undefined when none can be read. */
export const manifestAt = (
  io: FileReader,
  directory: string,
): Record<string, unknown> | undefined => {
  const text = textOf(io, join(directory, 'package.json'))
  if (text === undefined) return undefined
  try {
    const manifest: unknown = JSON.parse(text)
    return typeof manifest === 'object' && manifest !== null
      ? (manifest as Record<string, unknown>)
      : undefined
  } catch {
    return undefined
  }
}
