import { resolve } from 'node:path'

import { ConfigError } from '@syntopica/gate-kit/ConfigError'

import type { CommandIo } from '@/commands/CommandIo.js'
import type { Observation } from '@/model/Observation.js'
import type { TestFile } from '@/model/TestFile.js'

export const doctorObservations = (
  io: CommandIo,
  inventory: TestFile[],
  files: string[],
): Observation[] => {
  if (files.length === 0) return []
  const known = new Set(inventory.map((entry) => resolve(io.root, entry.file)))
  const subset = [...new Set(files.map((file) => resolve(io.root, file)))]
  if (!subset.every((file) => known.has(file)))
    throw new ConfigError(
      '--doctor-subset requires exact test files listed by the installed Vitest',
    )
  return [io.vitestDoctor(io.root, subset)]
}
