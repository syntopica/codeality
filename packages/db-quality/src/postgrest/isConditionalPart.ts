import type ts from 'typescript'

import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** True when `part` may not run although its parent does: a branch, a loop body, the right of `&&`, a nested function. */
export const isConditionalPart = (
  compiler: TypeScriptModule,
  part: ts.Node,
): boolean => {
  const { parent } = part
  if (compiler.isIfStatement(parent)) return part !== parent.expression
  if (compiler.isConditionalExpression(parent)) return part !== parent.condition
  if (compiler.isIterationStatement(parent, false))
    return part === parent.statement
  if (compiler.isBinaryExpression(parent))
    return (
      part === parent.right &&
      [
        compiler.SyntaxKind.AmpersandAmpersandToken,
        compiler.SyntaxKind.BarBarToken,
        compiler.SyntaxKind.QuestionQuestionToken,
      ].includes(parent.operatorToken.kind)
    )
  return (
    compiler.isCaseOrDefaultClause(parent) ||
    compiler.isCatchClause(parent) ||
    compiler.isFunctionLike(parent)
  )
}
