import type { CommandIo } from '@/commands/CommandIo.js'
import { cacheObservations } from '@/commands/cacheObservations.js'
import { doctorObservations } from '@/commands/doctorObservations.js'
import { pathList } from '@/measure/pathList.js'
import type { Observation } from '@/model/Observation.js'
import type { TestFile } from '@/model/TestFile.js'

export const measureDiagnostics = (
  io: CommandIo,
  values: Record<string, string | boolean | undefined>,
  files: TestFile[],
): Observation[] => {
  return [
    ...cacheObservations(
      io,
      'eslint',
      pathList(values['lint-targets'], '--lint-targets'),
    ),
    ...cacheObservations(
      io,
      'prettier',
      pathList(values['format-targets'], '--format-targets'),
    ),
    ...doctorObservations(
      io,
      files,
      pathList(values['doctor-subset'], '--doctor-subset'),
    ),
  ]
}
