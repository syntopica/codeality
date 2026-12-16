import { parse } from 'smol-toml'

import { hashCommentReason } from '../../config/hashCommentReason.mjs'
import { lineOfEntry } from '../../config/lineOfEntry.mjs'
import { readProjectFile } from '../../config/readProjectFile.mjs'
import { readReference } from '../../config/readReference.mjs'
import { weakened } from '../../config/weakened.mjs'

/** clippy.toml keeps each complexity threshold at or below the shipped one. */
export async function clippyFindings(root) {
  const path = 'clippy.toml'
  const text = await readProjectFile(root, path)
  if (text === null) return []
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
