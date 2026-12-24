import { type Node, traverseFast } from '@babel/types'

import { fastCheckNames } from '@/inventory/fastCheckNames.js'
import { floatingAssert } from '@/inventory/floatingAssert.js'
import { parseSource } from '@/inventory/parseSource.js'

/** `file:line` of every asynchronous property nobody waits for. */
export const floatingPropertyEvidence = (
  file: string,
  source: string,
): string[] => {
  if (!source.includes('fast-check')) return []
  const tree = parseSource(file, source)
  if (tree === undefined) return []
  const nodes: Node[] = []
  const names = new Set<string>()
  traverseFast(tree, (node) => {
    if (node.type === 'ImportDeclaration') {
      for (const name of fastCheckNames(node)) names.add(name)
    }
    if (node.type === 'ExpressionStatement') nodes.push(node)
  })
  return nodes
    .flatMap((node) => floatingAssert(node, names))
    .map((line) => `${file}:${String(line)}`)
}
