import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { parse } from 'jsonc-parser'

import { stripBom } from '../config/stripBom.mjs'
import { isGeneratedTsConfigPath } from './isGeneratedTsConfigPath.mjs'

/**
 * Whether the root tsconfig extends a generated one, or is a solution file
 * (`"files": []`) that only references generated ones, as Nuxt 4 writes it.
 */
export async function extendsGeneratedTsConfig(root) {
  const errors = []
  let parsed
  try {
    // `root` is the directory this CLI was invoked against — reading its
    // tsconfig is the tool's job, not untrusted input.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const raw = await readFile(resolve(root, 'tsconfig.json'), 'utf8')
    parsed = parse(stripBom(raw), errors, {
      allowTrailingComma: true,
    })
  } catch {
    return false
  }
  // Treat an unreadable config as authored rather than generated, so an
  // unparseable file never silently drops a requirement.
  if (errors.length || !parsed) return false
  const { extends: field, files, include, references } = parsed
  const entries = Array.isArray(field) ? field : field == null ? [] : [field]
  if (entries.some((entry) => isGeneratedTsConfigPath(entry))) return true
  return (
    files?.length === 0 &&
    include === undefined &&
    Array.isArray(references) &&
    references.length > 0 &&
    references.every((entry) => isGeneratedTsConfigPath(entry?.path ?? ''))
  )
}
