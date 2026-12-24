import type { FunctionState } from '@/rules/FunctionState.js'
import type { NameUse } from '@/rules/NameUse.js'
import { unquotedIdentifier } from '@/sql/unquotedIdentifier.js'

/** The schema of an unqualified name: the first of the path for a new object, the first that holds it for a known one. */
export const schemaInPath = (
  path: string[],
  tables: Map<string, unknown>,
  functions: FunctionState[],
  { kind, name, creates }: NameUse,
): string => {
  const first = path[0] ?? 'public'
  if (creates) return first
  const holds = (schema: string): boolean => {
    const qualified = `${schema}.${unquotedIdentifier(name)}`
    return kind === 'table'
      ? tables.has(qualified)
      : functions.some((state) => state.name === qualified)
  }
  return path.find(holds) ?? (path.includes('public') ? 'public' : first)
}
