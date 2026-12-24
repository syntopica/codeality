import type { TSESTree } from '@typescript-eslint/utils'

import { boundIdentifierNames } from '@/utils/bound-identifier-names.js'
import { createRule } from '@/utils/create-rule.js'
import { isConfigOrDeclarationFilename } from '@/utils/is-config-or-declaration-filename.js'
import { isNextProxyFilename } from '@/utils/is-next-proxy-filename.js'
import { isStoryFilename } from '@/utils/is-story-filename.js'
import { statementExportedNames } from '@/utils/statement-exported-names.js'

type Options = []

type MessageIds = 'hiddenDeclaration'

export default createRule<Options, MessageIds>({
  name: 'no-hidden-top-level-declarations',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow non-exported top-level functions, classes, constants, interfaces, and type aliases.',
    },
    schema: [],
    messages: {
      hiddenDeclaration:
        'Top-level declaration "{{name}}" is not exported. The Primary Unit Rule forbids hidden internal helpers or types at the module scope.',
    },
  },
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- meta.defaultOptions needs ESLint 9.15; the peer range starts at 9.0
  defaultOptions: [],
  create(context) {
    const filename = context.filename || context.physicalFilename || ''

    if (
      isConfigOrDeclarationFilename(filename) ||
      isStoryFilename(filename) ||
      // dependency-cruiser loads CommonJS config only, while the shared
      // factory is TypeScript, so every adopting repo reaches it through jiti:
      // a destructuring at module scope that this rule reads as a hidden
      // helper. The file's shape is dictated by the tool, not by the author.
      // The exemption lives here rather than in a shared flat-config block
      // because a repo that composes eslint-plugin-code-policy's own preset
      // after @syntopica/eslint-config re-enables the rule and defeats it --
      // measured in consumer-p, whose config does exactly that.
      filename.endsWith('.dependency-cruiser.cjs') ||
      filename.endsWith('.vue') || // SFC <script setup> bindings are reactive state, never exported
      filename.endsWith('.astro') || // nor can frontmatter bindings be exported
      isNextProxyFilename(filename) // Exempt explicit configuration or typings
    ) {
      return {}
    }

    return {
      Program(node: TSESTree.Program) {
        const exported = new Set(node.body.flatMap(statementExportedNames))

        // Find unexported declarations
        for (const stmt of node.body) {
          if (stmt.type === 'VariableDeclaration') {
            for (const decl of stmt.declarations) {
              for (const name of boundIdentifierNames(decl.id)) {
                if (!exported.has(name)) {
                  context.report({
                    node: decl,
                    messageId: 'hiddenDeclaration',
                    data: { name },
                  })
                }
              }
            }
          } else if (
            (stmt.type === 'FunctionDeclaration' ||
              stmt.type === 'ClassDeclaration' ||
              stmt.type === 'TSTypeAliasDeclaration' ||
              stmt.type === 'TSInterfaceDeclaration' ||
              stmt.type === 'TSEnumDeclaration') &&
            stmt.id?.type === 'Identifier' &&
            !exported.has(stmt.id.name)
          ) {
            context.report({
              node: stmt,
              messageId: 'hiddenDeclaration',
              data: { name: stmt.id.name },
            })
          }
        }
      },
    }
  },
})
