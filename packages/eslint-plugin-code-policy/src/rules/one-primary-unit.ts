import type { TSESTree } from '@typescript-eslint/utils'

import { boundIdentifierNames } from '@/utils/bound-identifier-names.js'
import { createRule } from '@/utils/create-rule.js'
import { exportedReferenceName } from '@/utils/exported-reference-name.js'
import { isExemptEntryFilename } from '@/utils/is-exempt-entry-filename.js'
import { isFactoryDestructuring } from '@/utils/is-factory-destructuring.js'
import { isFrameworkExport } from '@/utils/is-framework-export.js'
import { isNextProxyFilename } from '@/utils/is-next-proxy-filename.js'
import { isSchemaDerivedType } from '@/utils/is-schema-derived-type.js'
import { isStoryFilename } from '@/utils/is-story-filename.js'
import { localValueNames } from '@/utils/local-value-names.js'

type Options = []

type MessageIds = 'multiplePrimaryUnits'

export default createRule<Options, MessageIds>({
  name: 'one-primary-unit',
  meta: {
    type: 'problem',
    docs: {
      description:
        'A file must not export more than one primary top-level unit.',
    },
    schema: [],
    messages: {
      multiplePrimaryUnits:
        'File contains multiple primary exported units (found {{count}}). The Atomic File Rule allows at most one primary exported unit per file; move this one to its own file.',
    },
  },
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- meta.defaultOptions needs ESLint 9.15; the peer range starts at 9.0
  defaultOptions: [],
  create(context) {
    const filename = context.filename || context.physicalFilename || ''

    if (
      isExemptEntryFilename(filename) ||
      isNextProxyFilename(filename) ||
      isStoryFilename(filename)
    ) {
      return {}
    }

    const isReserved = (name: string) =>
      isFrameworkExport(name, filename, context.cwd)

    return {
      Program(node: TSESTree.Program) {
        let exportCount = 0
        const exportedEntities: TSESTree.Node[] = []
        const valueNames = localValueNames(node)
        const unitNames = new Set<string>()
        let defaultExport: TSESTree.ExportDefaultDeclaration | undefined

        for (const statement of node.body) {
          if (statement.type === 'ExportNamedDeclaration') {
            if (statement.declaration) {
              if (statement.declaration.type === 'VariableDeclaration') {
                for (const decl of statement.declaration.declarations) {
                  // One declarator can bind several names:
                  // `export const { a, b } = source` exports two units, and
                  // counting the declarator instead would let it pass.
                  const names = boundIdentifierNames(decl.id).filter(
                    (name) => !isReserved(name),
                  )
                  if (!names.length) continue
                  for (const name of names) unitNames.add(name)
                  // Destructuring one call's result is one unit, not one per
                  // name: the factory returns a single object and the names
                  // are how it hands the pieces over.
                  const units = isFactoryDestructuring(decl) ? 1 : names.length
                  for (let index = 0; index < units; index += 1) {
                    exportCount += 1
                    exportedEntities.push(decl)
                  }
                }
              } else {
                const declaration = statement.declaration
                if (
                  declaration.type === 'FunctionDeclaration' ||
                  declaration.type === 'ClassDeclaration' ||
                  declaration.type === 'TSTypeAliasDeclaration' ||
                  declaration.type === 'TSInterfaceDeclaration' ||
                  declaration.type === 'TSEnumDeclaration'
                ) {
                  const name =
                    declaration.type === 'TSTypeAliasDeclaration'
                      ? declaration.id.name
                      : (declaration.id?.name ?? null)
                  if (name && isReserved(name)) continue
                  // A type derived from a schema declared in this same file is
                  // that schema's signature, not a second unit.
                  if (isSchemaDerivedType(declaration, valueNames)) continue
                  if (name) unitNames.add(name)
                  exportCount += 1
                  exportedEntities.push(declaration)
                }
              }
            } else {
              for (const specifier of statement.specifiers) {
                const name =
                  specifier.exported.type === 'Identifier'
                    ? specifier.exported.name
                    : null
                if (name && isReserved(name)) continue
                if (
                  !statement.source &&
                  specifier.local.type === 'Identifier'
                ) {
                  unitNames.add(specifier.local.name)
                }
                exportCount += 1
                exportedEntities.push(specifier)
              }
            }
          } else if (
            statement.type === 'ExportDefaultDeclaration' &&
            // An overload signature belongs to the implementation below it.
            statement.declaration.type !== 'TSDeclareFunction'
          ) {
            defaultExport = statement
          }
        }

        // `export default memo(Foo)` beside `export function Foo` gives one
        // unit a second name.
        const defaultName = exportedReferenceName(defaultExport?.declaration)
        if (defaultExport && !(defaultName && unitNames.has(defaultName))) {
          exportCount += 1
          exportedEntities.push(defaultExport)
          exportedEntities.sort((a, b) => a.range[0] - b.range[0])
        }

        if (exportCount > 1) {
          let reported = 0
          for (const entity of exportedEntities) {
            if (reported > 0) {
              context.report({
                node: entity,
                messageId: 'multiplePrimaryUnits',
                data: { count: String(exportCount) },
              })
            }
            reported += 1
          }
        }
      },
    }
  },
})
