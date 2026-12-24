import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { configTools } from './configTools.mjs'

const TEMPLATES = new URL('../../templates/', import.meta.url)

/**
 * The packages a created config needs and its own project does not declare:
 * the template's tools for that file and the baseline packages the file
 * imports. One declared by a workspace member satisfies `npm:packages`, yet
 * the project above it cannot import it.
 */
export async function planConfigPackages(
  { template, file, content, deps, catalog },
  base,
) {
  const tools = JSON.parse(
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a file this package ships
    await readFile(
      fileURLToPath(new URL(`${template}/tools.json`, TEMPLATES)),
      'utf8',
    ),
  )
  const imported = Object.entries(catalog).filter(
    ([name]) => content.includes(`'${name}'`) || content.includes(`'${name}/`),
  )
  const packages = Object.entries({
    ...configTools(tools[file], content),
    ...Object.fromEntries(imported),
  })
    .filter(([name]) => deps[name] == null)
    .map(([name, range]) => `${name}@${range}`)
    .sort()
  return packages.length
    ? [{ ...base, kind: 'command', action: 'add', packages }]
    : []
}
