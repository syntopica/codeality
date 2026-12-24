import { traverseFast, type File, type Node } from '@babel/types'

import { pathTextIn } from '@/affected/suite/pathTextIn.js'
import { variableValue } from '@/affected/suite/variableValue.js'

/**
 * The paths a configuration value may hold: its strings, the ones a template
 * or a `resolve()` call builds, and those of the variables of the same file it
 * names. More than it loads, so the caller keeps only files that exist.
 */
export const pathTexts = (
  tree: File,
  value: Node,
  seen: readonly string[] = [],
): string[] => {
  const texts: string[] = []
  traverseFast(value, (node) => {
    const text = pathTextIn(node)
    if (text !== undefined && text !== '') texts.push(text)
    if (node.type !== 'Identifier' || seen.includes(node.name)) return
    const named = variableValue(tree, node.name)
    if (named !== undefined)
      texts.push(...pathTexts(tree, named, [...seen, node.name]))
  })
  return texts
}
