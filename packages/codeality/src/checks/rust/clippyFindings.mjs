import { parse } from 'smol-toml'

import { hashCommentReason } from '../../config/hashCommentReason.mjs'
import { lineOfEntry } from '../../config/lineOfEntry.mjs'
import { readReference } from '../../config/readReference.mjs'
import { weakened } from '../../config/weakened.mjs'
import { findRustConfig } from '../../rust/findRustConfig.mjs'

/** The clippy config in use keeps each threshold at or below the shipped one. */
export async function clippyFindings(project) {
  // clippy takes .clippy.toml over clippy.toml when both exist.
  const found = await findRustConfig(project, ['.clippy.toml', 'clippy.toml'])
  if (!found) return []
  const { path, text } = found
  const own = parse(text)
  return Object.entries(parse(await readReference('clippy')))
    .filter(([key, value]) => !(own[key] <= value))
    .map(([key, value]) => {
      const line = own[key] === undefined ? null : lineOfEntry(text, key)
      return weakened({
        id: 'rust:config',
        subject: key,
        path,
        line,
        actual: `${key} is ${own[key] ?? 'not set'}`,
        expected: `at most ${value}`,
        reason: line && hashCommentReason(text, line),
      })
    })
}
