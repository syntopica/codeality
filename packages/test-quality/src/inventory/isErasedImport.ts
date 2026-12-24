import type { ImportDeclaration } from '@babel/types'

/** Whether an import names types only: `import type x` or `import { type x }`. */
export const isErasedImport = (node: ImportDeclaration): boolean =>
  node.importKind === 'type' ||
  (node.specifiers.length > 0 &&
    node.specifiers.every(
      (specifier) =>
        specifier.type === 'ImportSpecifier' && specifier.importKind === 'type',
    ))
