import { parse } from '@babel/parser'
import { type Node, traverseFast } from '@babel/types'

import { fastCheckNames } from '@/inventory/fastCheckNames.js'
import { floatingAssert } from '@/inventory/floatingAssert.js'

/** `file:line` of every asynchronous property nobody waits for. */
export const floatingPropertyEvidence = (
  file: string,
  source: string,
): string[] => {
  if (!source.includes('fast-check')) return []
  const nodes: Node[] = []
  const names = new Set<string>()
  try {
    const tree = parse(source, {
      sourceType: 'unambiguous',
      plugins: [
        'typescript',
        ...(/\.[cm]?ts$/.test(file) ? ([] as const) : (['jsx'] as const)),
        'decorators-legacy',
      ],
    })
    traverseFast(tree, (node) => {
      if (node.type === 'ImportDeclaration') {
        for (const name of fastCheckNames(node)) names.add(name)
      }
      if (node.type === 'ExpressionStatement') nodes.push(node)
    })
  } catch {
    return []
  }
  return nodes
    .flatMap((node) => floatingAssert(node, names))
    .map((line) => `${file}:${String(line)}`)
}
