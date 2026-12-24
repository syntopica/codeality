import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { runKyselyTypeDrift } from '@/adapters/kysely/drift/runKyselyTypeDrift.js'
import type { Finding } from '@/model/Finding.js'

const PACKAGE_MODULES = join(
  import.meta.dirname,
  '..',
  '..',
  '..',
  '..',
  'node_modules',
)

/**
 * The drift findings for a project outside this package, whose node_modules
 * holds kysely and only the other packages named: what a pnpm project offers
 * the compiler. `live` is the db.d.ts kysely-codegen would write.
 */
export const driftProject = (
  live: string,
  files: Record<string, string>,
  installed: string[] = [],
): Finding[] => {
  const root = mkdtempSync(join(tmpdir(), 'dbq-drift-'))
  const write = (path: string, text: string): void => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  write('package.json', '{ "type": "module" }')
  write(
    'tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        strict: true,
        module: 'nodenext',
        target: 'es2022',
        types: [],
      },
    }),
  )
  for (const name of ['kysely', ...installed]) {
    const link = join(root, 'node_modules', name)
    mkdirSync(dirname(link), { recursive: true })
    symlinkSync(join(PACKAGE_MODULES, name), link)
  }
  for (const [path, text] of Object.entries(files)) write(path, text)
  return runKyselyTypeDrift({
    runner: (_command, args) => {
      writeFileSync(args[args.indexOf('--out-file') + 1] ?? '', live)
      return { status: 0, stdout: '', stderr: '', missing: false }
    },
    root,
    kysely: {
      roots: ['src'],
      objectNames: ['db'],
      databaseType: 'src/Database.ts#Database',
    },
    dbUrl: 'postgresql://u:p@localhost:5432/d',
    disabled: [],
  })
}
