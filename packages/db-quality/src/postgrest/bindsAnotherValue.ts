import type ts from 'typescript'

import { continuesQuery } from '@/postgrest/continuesQuery.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** True when `node` gives the name `variable` a value that does not continue its query: a declaration, a parameter or an assignment. */
export const bindsAnotherValue = (
  compiler: TypeScriptModule,
  node: ts.Node,
  variable: string,
): boolean => {
  const named = (name: ts.Node): boolean =>
    compiler.isIdentifier(name) && name.text === variable
  if (compiler.isVariableDeclaration(node))
    return (
      named(node.name) &&
      (node.initializer !== undefined ||
        compiler.isForOfStatement(node.parent.parent))
    )
  if (compiler.isParameter(node) || compiler.isBindingElement(node))
    return named(node.name)
  return (
    compiler.isBinaryExpression(node) &&
    node.operatorToken.kind === compiler.SyntaxKind.EqualsToken &&
    named(node.left) &&
    !continuesQuery(compiler, node.right, variable)
  )
}
