import type { TSESTree } from '@typescript-eslint/utils'

import { boundIdentifierNames } from '@/utils/bound-identifier-names.js'
import { declarationKind } from '@/utils/declaration-kind.js'

/** Every name a module declares without exporting it there, with its kind. */
export function localDeclarationKinds(
  program: TSESTree.Program,
): Map<string, string> {
  const kinds = new Map<string, string>()
  for (const statement of program.body) {
    const names =
      statement.type === 'VariableDeclaration'
        ? statement.declarations.flatMap(({ id }) => boundIdentifierNames(id))
        : 'id' in statement && statement.id?.type === 'Identifier'
          ? [statement.id.name]
          : []
    if (statement.type === 'TSImportEqualsDeclaration') continue
    for (const name of names) kinds.set(name, declarationKind(statement))
  }
  return kinds
}
