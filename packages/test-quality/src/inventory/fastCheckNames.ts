import type { ImportDeclaration } from '@babel/types'

/** The local names a file gives to fast-check itself and to its `assert`. */
export const fastCheckNames = (node: ImportDeclaration): string[] =>
  /^(?:fast-check|@fast-check\/vitest)$/.test(node.source.value)
    ? node.specifiers.flatMap((specifier) => {
        if (specifier.type !== 'ImportSpecifier') return [specifier.local.name]
        const { imported, local } = specifier
        const name =
          imported.type === 'Identifier' ? imported.name : imported.value
        return name === 'fc' || name === 'assert' || name === 'default'
          ? [local.name]
          : []
      })
    : []
