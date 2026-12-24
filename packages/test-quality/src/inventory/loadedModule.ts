import type { Node } from '@babel/types'

import { isErasedImport } from '@/inventory/isErasedImport.js'

/**
 * The module a node loads when the file loads: `import x from`, `import 'x'`
 * or `require('x')`. A type-only import is erased, and a dynamic `import()`
 * is not one of these forms.
 */
export const loadedModule = (node: Node): string | undefined => {
  if (node.type === 'ImportDeclaration')
    return isErasedImport(node) ? undefined : node.source.value
  if (
    node.type !== 'CallExpression' ||
    node.callee.type !== 'Identifier' ||
    node.callee.name !== 'require'
  )
    return undefined
  const [argument] = node.arguments
  return argument?.type === 'StringLiteral' ? argument.value : undefined
}
