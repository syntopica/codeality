import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const TEMPLATES = new URL('../../templates/', import.meta.url)

/**
 * The text of a config as a template ships it, or null when that template
 * has none. Shipped with a `.template` suffix so no tool takes the copy for
 * a live config of this package.
 */
export async function readTemplateFile(template, name) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a file this package ships
    return await readFile(
      fileURLToPath(new URL(`${template}/${name}.template`, TEMPLATES)),
      'utf8',
    )
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}
