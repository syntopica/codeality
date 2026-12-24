import type { TSESTree } from '@typescript-eslint/utils'

import { exportedReferenceName } from '@/utils/exported-reference-name.js'

/**
 * The bindings a `module.exports = foo` or `module.exports = { foo, bar }`
 * statement exports. Empty for any other statement.
 */
export function commonjsExportedNames(
  statement: TSESTree.ProgramStatement,
): string[] {
  if (
    statement.type !== 'ExpressionStatement' ||
    statement.expression.type !== 'AssignmentExpression'
  ) {
    return []
  }
  const { left, right } = statement.expression
  if (
    left.type !== 'MemberExpression' ||
    left.object.type !== 'Identifier' ||
    left.object.name !== 'module' ||
    left.property.type !== 'Identifier' ||
    left.property.name !== 'exports'
  ) {
    return []
  }
  const values =
    right.type === 'ObjectExpression'
      ? right.properties.map((property) =>
          property.type === 'Property' ? property.value : undefined,
        )
      : [right]
  return values
    .map((value) => exportedReferenceName(value))
    .filter((name) => name !== null)
}
