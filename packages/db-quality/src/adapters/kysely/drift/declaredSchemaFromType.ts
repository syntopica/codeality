import type { DeclaredProperty } from '@/adapters/kysely/drift/DeclaredProperty.js'
import { declaredPropertyOf } from '@/adapters/kysely/drift/declaredPropertyOf.js'
import type { DeclaredSchema } from '@/adapters/kysely/drift/DeclaredSchema.js'
import type { DriftTypeScript } from '@/adapters/kysely/drift/DriftTypeScript.js'
import type ts from 'typescript'

// Reads the hand-written type's shape off the checker: each table to its own
// location and its columns' locations. TypeScript gives no declaration to a
// property of a mapped type over literal keys (`Record<'a' | 'b', Row>`) or
// with an `as` clause (Drizzle's `Kyselify`), so such a column is located at
// its table, and such a table at the exported type.
export const declaredSchemaFromType = (
  tsModule: DriftTypeScript,
  checker: ts.TypeChecker,
  declaredType: ts.Type,
  exportedType: DeclaredProperty,
): DeclaredSchema => {
  const declared: DeclaredSchema = new Map()
  for (const tableSymbol of checker.getPropertiesOfType(declaredType)) {
    const declaration =
      tableSymbol.valueDeclaration ?? tableSymbol.declarations?.[0]
    const property =
      declaration === undefined
        ? exportedType
        : declaredPropertyOf(tsModule, declaration)
    const tableType = checker.getTypeOfSymbol(tableSymbol)
    const columns = new Map<string, DeclaredProperty>()
    for (const columnSymbol of checker.getPropertiesOfType(tableType)) {
      const columnDeclaration =
        columnSymbol.valueDeclaration ?? columnSymbol.declarations?.[0]
      columns.set(
        columnSymbol.name,
        columnDeclaration === undefined
          ? property
          : declaredPropertyOf(tsModule, columnDeclaration),
      )
    }
    declared.set(tableSymbol.name, { property, columns })
  }
  return declared
}
