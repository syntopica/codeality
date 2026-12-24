import type { TSESTree } from '@typescript-eslint/utils'

import { exportedReferenceName } from '@/utils/exported-reference-name.js'

/**
 * Whether a module-scope node is the default export of its file, in place or
 * through its name further down.
 */
export function isDefaultExport(
  node: TSESTree.Node,
  name: string | null,
): boolean {
  if (node.parent?.type === 'ExportDefaultDeclaration') return true
  if (!name) return false
  let root = node
  while (root.parent) root = root.parent
  return (
    root.type === 'Program' &&
    root.body.some(
      (statement) =>
        statement.type === 'ExportDefaultDeclaration' &&
        exportedReferenceName(statement.declaration) === name,
    )
  )
}
