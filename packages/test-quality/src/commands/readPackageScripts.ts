import { join } from 'node:path'

import type { CommandIo } from '@/commands/CommandIo.js'
import type { PackageScripts } from '@/commands/PackageScripts.js'

export const readPackageScripts = (io: CommandIo): Record<string, string> =>
  (
    JSON.parse(
      io.readText(join(io.root, 'package.json')) ?? '{}',
    ) as PackageScripts
  ).scripts ?? {}
