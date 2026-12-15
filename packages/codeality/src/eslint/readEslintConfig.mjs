import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { readConfigModule } from './readConfigModule.mjs'

/**
 * A project's flat ESLint config, read as source and never executed: the
 * `@syntopica/eslint-config/<subpath>` factories it calls in its exported
 * array, the rules it turns `off` or `warn` (with the comment right above
 * the entry or its config object as the reason), and `dynamic` when an
 * element is neither a preset call, an object literal, nor reached from a
 * binding another package exports, so presets may hide behind it. Null when the project has no `eslint.config.*`.
 */
export async function readEslintConfig(root) {
  let path
  let text
  for (const name of ['ts', 'mts', 'js', 'mjs', 'cjs'].map(
    (extension) => `eslint.config.${extension}`,
  )) {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      text = await readFile(resolve(root, name), 'utf8')
      path = name
      break
    } catch {
      /* try the next name */
    }
  }
  if (text === undefined) return null

  return { path, ...(await readConfigModule(root, path, text)) }
}
