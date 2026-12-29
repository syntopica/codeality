import { readdirSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

/**
 * The effective compiler options of the tsconfig files of a project, `extends`
 * included. As an ESLint setting they are part of the cache key: `--cache`
 * alone keys on file content and configuration, so it repeats typed results
 * made under other options.
 * shortcut: reads `tsconfig*.json` of the root directory only; follow
 * `references` when a nested project needs it.
 */
export const tsconfigOptions = (rootDir: string): string =>
  JSON.stringify(
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the root of the linted project
    readdirSync(rootDir)
      .filter((name) => /^tsconfig[\w.-]*\.json$/.test(name))
      .toSorted((a, b) => a.localeCompare(b))
      .map((name) => {
        const { config } = ts.readConfigFile(path.join(rootDir, name), (file) =>
          ts.sys.readFile(file),
        ) as { config?: unknown }
        // Only the options are wanted, so the source files are not listed.
        const host = { ...ts.sys, readDirectory: () => [] }
        return ts.parseJsonConfigFileContent(config ?? {}, host, rootDir)
          .options
      }),
  )
