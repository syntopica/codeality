import { findNodeAtLocation, getNodeValue, parseTree } from 'jsonc-parser'

import { jsoncComments } from '../../config/jsoncComments.mjs'
import { readProjectFile } from '../../config/readProjectFile.mjs'
import { readReference } from '../../config/readReference.mjs'
import { weakened } from '../../config/weakened.mjs'
import { commentAbove } from '../../eslint/commentAbove.mjs'
import { lineAt } from '../../eslint/lineAt.mjs'
import { isGeneratedTsConfigPath } from '../../legacy/isGeneratedTsConfigPath.mjs'
import { STRICT_FLAGS } from './strictFlags.mjs'

/**
 * A tsconfig that extends a preset and then turns its strictness back off.
 * Reads the root tsconfig and, for a solution root, each project it
 * references; a flag with a comment right above it is `info`.
 */
export const tsconfigStrictnessCheck = {
  id: 'tsconfig:strictness',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'No tsconfig turns off a strict compiler option of the base preset without a comment above it saying why.',
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    if (ctx.npmError) throw ctx.npmError
    const base = JSON.parse(await readReference('tsconfig')).compilerOptions
    const findings = []
    const paths = [
      'tsconfig.json',
      ...(ctx.npm.tsconfigs?.leaves ?? [])
        .map((leaf) => leaf.config)
        .filter((config) => !isGeneratedTsConfigPath(config)),
    ]
    for (const path of paths) {
      const text = await readProjectFile(ctx.project.abs, path)
      const tree = text === null ? undefined : parseTree(text)
      if (!tree) continue
      const comments = jsoncComments(text)
      for (const flag of STRICT_FLAGS) {
        const node = findNodeAtLocation(tree, ['compilerOptions', flag])
        if (!node) continue
        // The flags `strict` turns on are not spelled out in the preset.
        const expected = base[flag] ?? true
        const value = getNodeValue(node)
        if (value === expected) continue
        const offset = node.parent.offset
        findings.push(
          weakened({
            id: 'tsconfig:strictness',
            subject: flag,
            path,
            line: lineAt(text, offset),
            actual: `${flag} is ${JSON.stringify(value)}`,
            expected: `${expected}`,
            reason: commentAbove(text, comments, offset),
          }),
        )
      }
    }
    return findings
  },
}
