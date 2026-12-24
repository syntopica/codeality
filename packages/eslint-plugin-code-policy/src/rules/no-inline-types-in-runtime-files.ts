import type { TSESTree } from '@typescript-eslint/utils'

import { createRule } from '@/utils/create-rule.js'
import { isAnonymousTypeLiteral } from '@/utils/is-anonymous-type-literal.js'
import { isConfigOrDeclarationFilename } from '@/utils/is-config-or-declaration-filename.js'
import { isInFolder } from '@/utils/is-in-folder.js'
import { isNextProxyFilename } from '@/utils/is-next-proxy-filename.js'
import { isSchemaDerivedType } from '@/utils/is-schema-derived-type.js'
import { isStoryFilename } from '@/utils/is-story-filename.js'
import { localValueNames } from '@/utils/local-value-names.js'

type Options = []

type MessageIds = 'inlineTypeInRuntimeFile' | 'anonymousTypeLiteral'

export default createRule<Options, MessageIds>({
  name: 'no-inline-types-in-runtime-files',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow inline interfaces and type aliases inside runtime files when they are not the primary unit.',
    },
    schema: [],
    messages: {
      inlineTypeInRuntimeFile:
        'Inline types (interfaces or type aliases) are not permitted within runtime files. Please extract this type into its own dedicated file (e.g., {{name}}Props.ts or {{name}}State.ts) according to the Atomic File architecture.',
      anonymousTypeLiteral:
        'Anonymous object types are not permitted within runtime files. Name this shape and extract it into its own dedicated file according to the Atomic File architecture.',
    },
  },
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- meta.defaultOptions needs ESLint 9.15; the peer range starts at 9.0
  defaultOptions: [],
  create(context) {
    const filename = context.filename || context.physicalFilename || ''

    if (
      isConfigOrDeclarationFilename(filename) ||
      isNextProxyFilename(filename) ||
      isStoryFilename(filename) ||
      filename.endsWith('.astro') || // frontmatter declares `Props` in place
      isInFolder(filename, context.cwd, 'types')
    ) {
      return {}
    }

    return {
      TSTypeLiteral(node: TSESTree.TSTypeLiteral) {
        if (isAnonymousTypeLiteral(context.sourceCode.getAncestors(node))) {
          context.report({ node, messageId: 'anonymousTypeLiteral' })
        }
      },
      Program(node: TSESTree.Program) {
        let hasRuntimeCode = false
        const valueNames = localValueNames(node)

        const types: Array<{
          node:
            TSESTree.TSTypeAliasDeclaration | TSESTree.TSInterfaceDeclaration
          name: string
        }> = []

        for (const stmt of node.body) {
          let decl: TSESTree.Node = stmt
          if (
            (stmt.type === 'ExportNamedDeclaration' ||
              stmt.type === 'ExportDefaultDeclaration') &&
            stmt.declaration
          ) {
            decl = stmt.declaration
          }

          if (
            decl.type === 'TSTypeAliasDeclaration' ||
            decl.type === 'TSInterfaceDeclaration'
          ) {
            // `type Foo = z.infer<typeof fooSchema>` beside its schema is the
            // schema's signature, not a second unit: moving it out would
            // import the schema straight back.
            if (!isSchemaDerivedType(decl, valueNames)) {
              types.push({ node: decl, name: decl.id?.name ?? 'unknown' })
            }
          } else if (
            stmt.type !== 'ImportDeclaration' &&
            stmt.type !== 'ExportAllDeclaration' &&
            stmt.type !== 'EmptyStatement' &&
            stmt.type !== 'TSImportEqualsDeclaration' &&
            !(
              (stmt.type === 'ExportNamedDeclaration' ||
                stmt.type === 'ExportDefaultDeclaration') &&
              !stmt.declaration
            )
          ) {
            hasRuntimeCode = true
          }
        }

        if (hasRuntimeCode && types.length > 0) {
          for (const t of types) {
            context.report({
              node: t.node,
              messageId: 'inlineTypeInRuntimeFile',
              data: {
                name: t.name.replace(/(?:Props|State|Type|Interface)$/i, ''),
              },
            })
          }
        }
      },
    }
  },
})
