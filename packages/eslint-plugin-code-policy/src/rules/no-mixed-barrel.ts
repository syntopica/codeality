import type { TSESTree } from '@typescript-eslint/utils'

import { createRule } from '@/utils/create-rule.js'
import { declarationKind } from '@/utils/declaration-kind.js'
import { isIndexFilename } from '@/utils/is-index-filename.js'
import { localDeclarationKinds } from '@/utils/local-declaration-kinds.js'

type Options = []

type MessageIds = 'mixedBarrel'

export default createRule<Options, MessageIds>({
  name: 'no-mixed-barrel',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow barrel files (index.*) that mix re-exports from other modules with inline declarations.',
    },
    schema: [],
    messages: {
      mixedBarrel:
        'Barrel file mixes re-exports from other modules with inline {{kind}} declarations. ' +
        'Either keep this file as a pure barrel (re-exports only) or move inline declarations to their own files.',
    },
  },
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- meta.defaultOptions needs ESLint 9.15; the peer range starts at 9.0
  defaultOptions: [],
  create(context) {
    const filename = context.filename || context.physicalFilename || ''

    // Only applies to barrel/index files
    if (!isIndexFilename(filename)) {
      return {}
    }

    return {
      Program(node: TSESTree.Program) {
        const inlineDeclarations: {
          node: TSESTree.Node
          kind: string
        }[] = []
        const localKinds = localDeclarationKinds(node)
        const importedNames = new Set(
          node.body.flatMap((stmt) =>
            stmt.type === 'ImportDeclaration'
              ? stmt.specifiers.map(({ local }) => local.name)
              : [],
          ),
        )
        let hasRemoteReexport = false

        for (const stmt of node.body) {
          if (stmt.type === 'ExportNamedDeclaration') {
            if (stmt.source) {
              // export { X } from '...' or export type { X } from '...'
              hasRemoteReexport = true
            } else if (stmt.declaration) {
              // export type Foo = { ... } or export const x = ...
              inlineDeclarations.push({
                node: stmt,
                kind: declarationKind(stmt.declaration),
              })
            } else {
              // export { x }: inline when x is declared here, a re-export
              // written in two steps when it is imported.
              for (const specifier of stmt.specifiers) {
                const kind =
                  specifier.local.type === 'Identifier' &&
                  localKinds.get(specifier.local.name)
                if (kind) inlineDeclarations.push({ node: specifier, kind })
              }
            }
          } else if (stmt.type === 'ExportAllDeclaration') {
            // export * from '...' — source is always present on ExportAllDeclaration
            hasRemoteReexport = true
          } else if (
            stmt.type === 'ExportDefaultDeclaration' &&
            !(
              stmt.declaration.type === 'Identifier' &&
              importedNames.has(stmt.declaration.name)
            )
          ) {
            inlineDeclarations.push({ node: stmt, kind: 'default' })
          }
        }

        if (hasRemoteReexport && inlineDeclarations.length > 0) {
          for (const decl of inlineDeclarations) {
            context.report({
              node: decl.node,
              messageId: 'mixedBarrel',
              data: { kind: decl.kind },
            })
          }
        }
      },
    }
  },
})
