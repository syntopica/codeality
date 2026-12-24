import type { TSESTree } from '@typescript-eslint/utils'

import { commonjsExportedNames } from '@/utils/commonjs-exported-names.js'
import { exportedReferenceName } from '@/utils/exported-reference-name.js'

/**
 * Names of the bindings a statement exports apart from their declaration:
 * a specifier list, a default export, `export =` or `module.exports =`.
 */
export function statementExportedNames(
  statement: TSESTree.ProgramStatement,
): string[] {
  if (statement.type === 'ExportNamedDeclaration') {
    return statement.specifiers.flatMap(({ local }) =>
      local.type === 'Identifier' ? [local.name] : [],
    )
  }
  if (statement.type === 'ExportDefaultDeclaration') {
    return [exportedReferenceName(statement.declaration)].filter(
      (name) => name !== null,
    )
  }
  if (statement.type === 'TSExportAssignment') {
    return [exportedReferenceName(statement.expression)].filter(
      (name) => name !== null,
    )
  }
  return commonjsExportedNames(statement)
}
