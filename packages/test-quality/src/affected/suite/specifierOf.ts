import type { Node } from '@babel/types'

import { loadedModule } from '@/inventory/loadedModule.js'

/** The module a node can load, now or when called: a static, re-exporting or dynamic import, or a `require`. */
export const specifierOf = (node: Node): string | undefined => {
  if (
    node.type === 'ExportAllDeclaration' ||
    node.type === 'ExportNamedDeclaration'
  )
    return node.exportKind === 'type' ? undefined : node.source?.value
  if (node.type === 'ImportExpression')
    return node.source.type === 'StringLiteral' ? node.source.value : undefined
  return loadedModule(node)
}
