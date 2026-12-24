import type ts from 'typescript'

import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** The variable an expression is assigned to as it stands (`let q = <expr>`, `q = <expr>`); an awaited one has already run. */
export const assignedVariable = (
  compiler: TypeScriptModule,
  node: ts.Expression,
): string | undefined => {
  const { parent } = node
  if (compiler.isVariableDeclaration(parent))
    return compiler.isIdentifier(parent.name) ? parent.name.text : undefined
  return compiler.isBinaryExpression(parent) &&
    parent.operatorToken.kind === compiler.SyntaxKind.EqualsToken &&
    parent.right === node &&
    compiler.isIdentifier(parent.left)
    ? parent.left.text
    : undefined
}
