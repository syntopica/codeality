/* eslint-disable security/detect-non-literal-fs-filename -- every path is inside the temporary project this helper creates */
import { ESLint, type Linter } from 'eslint'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const TSCONFIG = JSON.stringify({
  compilerOptions: {
    strict: true,
    target: 'ES2024',
    module: 'ESNext',
    moduleResolution: 'Bundler',
    jsx: 'preserve',
    types: [],
  },
  include: ['**/*'],
})

/**
 * Lints `files` in a throwaway project with the given preset stack. Returns the
 * reported rules per file, a parse error included, and `null` for a file ESLint
 * was given no configuration for.
 */
export const lintProject = async (
  createConfig: (tsconfigRootDir: string) => readonly unknown[],
  files: Record<string, string>,
): Promise<Record<string, string[] | null>> => {
  // A real path: on macOS the temporary directory is behind a symlink, which
  // the TypeScript project service does not match against the tsconfig.
  const root = await realpath(await mkdtemp(path.join(tmpdir(), 'preset-')))
  try {
    await writeFile(path.join(root, 'tsconfig.json'), TSCONFIG)
    // eslint-plugin-import looks for the package a file belongs to.
    await writeFile(path.join(root, 'package.json'), '{ "name": "app" }')
    for (const [name, content] of Object.entries(files)) {
      await mkdir(path.dirname(path.join(root, name)), { recursive: true })
      await writeFile(path.join(root, name), content)
    }
    const eslint = new ESLint({
      cwd: root,
      overrideConfigFile: true,
      overrideConfig: createConfig(root) as Linter.Config[],
    })
    const results: Record<string, string[] | null> = {}
    for (const name of Object.keys(files)) {
      if (await eslint.isPathIgnored(name)) {
        results[name] = null
        continue
      }
      const [result] = await eslint.lintFiles(name)
      results[name] = result.messages.map(
        ({ ruleId, message }) => ruleId ?? message,
      )
    }
    return results
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}
