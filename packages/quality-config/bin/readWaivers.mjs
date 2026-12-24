import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { isIsoDate } from './isIsoDate.mjs'

/**
 * The dated exceptions of a gate, keyed by what they waive. A missing file
 * waives nothing. An entry without a reason or a real expiry date is an error:
 * `never` sorts after every date, so it would waive its subject for good.
 */
export async function readWaivers(path) {
  let raw
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    raw = await readFile(path, 'utf8')
  } catch {
    return {}
  }
  const file = basename(path)
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error(`${file} is not valid JSON.`)
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${file} must hold an object.`)
  }
  for (const [name, entry] of Object.entries(parsed)) {
    if (!entry?.reason || !entry?.expires) {
      throw new Error(
        `allowlist entry ${name} needs both \`reason\` and \`expires\`.`,
      )
    }
    if (!isIsoDate(entry.expires)) {
      throw new Error(
        `allowlist entry ${name}: \`expires\` must be a real date written ` +
          `YYYY-MM-DD, not ${JSON.stringify(entry.expires)}.`,
      )
    }
  }
  return parsed
}
