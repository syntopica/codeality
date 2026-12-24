import type { TSESTree } from '@typescript-eslint/utils'

/** How a barrel message names an inline declaration. */
export function declarationKind(declaration: TSESTree.Node): string {
  if (
    declaration.type === 'TSTypeAliasDeclaration' ||
    declaration.type === 'TSInterfaceDeclaration'
  ) {
    return 'type'
  }
  if (declaration.type === 'FunctionDeclaration') return 'function'
  if (declaration.type === 'ClassDeclaration') return 'class'
  return 'value'
}
