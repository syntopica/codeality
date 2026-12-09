import type { ImportDeclaration } from '@babel/types'

/** setTimeout imported from timers/promises takes its delay first. */
export const promiseTimerNames = (node: ImportDeclaration): string[] =>
  /^(?:node:)?timers\/promises$/.test(node.source.value)
    ? node.specifiers.flatMap((specifier) =>
        specifier.type === 'ImportSpecifier' &&
        specifier.imported.type === 'Identifier' &&
        specifier.imported.name === 'setTimeout'
          ? [specifier.local.name]
          : [],
      )
    : []
