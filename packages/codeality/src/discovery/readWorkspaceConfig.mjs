import { readFile } from 'node:fs/promises'
import { posix, resolve } from 'node:path'

import { stripBom } from '../config/stripBom.mjs'

/**
 * `<root>/codeality-workspace.json`: the repositories under a workspace root
 * that must not adopt the baseline (third-party clones), each with a reason.
 * Paths are normalized (`./foo/` is `foo`) to match how discovery spells a
 * directory relative to the root. Absent means nothing is ignored. An unreadable file throws, which the CLI
 * reports as invalid configuration rather than scanning with a guess.
 */
export async function readWorkspaceConfig(root) {
  const file = 'codeality-workspace.json'
  let raw
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    raw = await readFile(resolve(root, file), 'utf8')
  } catch {
    return { ignore: [] }
  }
  let parsed
  try {
    parsed = JSON.parse(stripBom(raw))
  } catch (error) {
    throw new Error(`${file} is not valid JSON: ${error.message}`, {
      cause: error,
    })
  }
  const ignore = parsed.ignore ?? []
  if (!Array.isArray(ignore))
    throw new Error(`${file}: "ignore" must be a list`)
  for (const entry of ignore) {
    if (typeof entry?.path !== 'string' || typeof entry.reason !== 'string') {
      throw new Error(
        `${file}: every "ignore" entry needs a "path" and a "reason"`,
      )
    }
  }
  return {
    ignore: ignore.map(({ path, reason }) => ({
      path: posix.normalize(path).replace(/\/+$/, ''),
      reason,
    })),
  }
}
