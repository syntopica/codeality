import { parse } from 'yaml'

import { hashCommentReason } from '../../config/hashCommentReason.mjs'
import { lineOfEntry } from '../../config/lineOfEntry.mjs'
import { readProjectFile } from '../../config/readProjectFile.mjs'
import { readReference } from '../../config/readReference.mjs'
import { weakened } from '../../config/weakened.mjs'
import { planNativeFinding } from '../../native/planNativeFinding.mjs'

/**
 * The configuration behind swift format and SwiftLint: both files exist, and
 * a rule disabled beyond the shipped list says why.
 */
export const swiftConfigCheck = {
  id: 'swift:config',
  ecosystem: 'swift',
  scope: 'project',
  description:
    '.swift-format and .swiftlint.yml exist, and each SwiftLint rule disabled beyond the shipped list has a comment saying why.',
  plan: planNativeFinding,
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    const root = ctx.project.abs
    const path = '.swiftlint.yml'
    const text = await readProjectFile(root, path)
    const missing = [
      ['.swift-format', await readProjectFile(root, '.swift-format')],
      [path, text],
    ]
      .filter(([, content]) => content === null)
      .map(([name]) => ({
        id: 'swift:config',
        subject: name,
        level: 'error',
        actual: `no ${name}`,
        expected: 'the file codeality-swift ships',
        evidence: [],
        detail: '`codeality-swift init --apply` writes it.',
      }))
    if (text === null) return missing
    const shipped = new Set(
      parse(await readReference('swiftlint')).disabled_rules,
    )
    return [
      ...missing,
      ...(parse(text)?.disabled_rules ?? [])
        .filter((rule) => !shipped.has(rule))
        .map((rule) => {
          const line = lineOfEntry(text, rule, /^disabled_rules:/)
          return weakened({
            id: 'swift:config',
            subject: rule,
            path,
            line,
            actual: `${rule} is disabled`,
            expected: `${rule} on`,
            reason: line && hashCommentReason(text, line),
          })
        }),
    ]
  },
}
