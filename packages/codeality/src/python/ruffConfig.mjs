import { dirname, join, relative, resolve } from 'node:path'

import { parse } from 'smol-toml'

import { readProjectFile } from '../config/readProjectFile.mjs'

/**
 * The Ruff configuration Ruff loads for a project: the nearest directory, up
 * to the repository root, that has one, and there `.ruff.toml` before
 * `ruff.toml` before `[tool.ruff]`. Returns `{ path, text, config, shadowed
 * }` with `path` relative to the project, or null. `shadowed` is true
 * when a `[tool.ruff]` table sits beside the file that wins.
 */
export async function ruffConfig(repoRoot, project) {
  for (let directory = project; ; directory = dirname(directory)) {
    const root = resolve(repoRoot, directory)
    const pyproject = await readProjectFile(root, 'pyproject.toml')
    const table = pyproject === null ? null : parse(pyproject).tool?.ruff
    for (const name of ['.ruff.toml', 'ruff.toml']) {
      const text = await readProjectFile(root, name)
      if (text === null) continue
      return {
        path: relative(project, join(directory, name)),
        text,
        config: parse(text),
        shadowed: Boolean(table),
      }
    }
    if (table) {
      return {
        path: relative(project, join(directory, 'pyproject.toml')),
        text: pyproject,
        config: table,
        shadowed: false,
      }
    }
    if (directory === '.') return null
  }
}
