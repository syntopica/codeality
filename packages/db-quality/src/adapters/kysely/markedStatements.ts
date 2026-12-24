import type { KyselyStatement } from '@/adapters/kysely/KyselyStatement.js'

/** Each statement with the indexes of the parameters that differ in the same statement of `again`. */
export const markedStatements = (
  statements: KyselyStatement[],
  again: KyselyStatement[] = [],
): KyselyStatement[] =>
  statements.map((statement, index) => {
    const other = again[index]
    if (other?.sql !== statement.sql) return statement
    const generated = statement.parameters.flatMap((value, at) =>
      JSON.stringify(value) === JSON.stringify(other.parameters[at])
        ? []
        : [at],
    )
    return generated.length === 0 ? statement : { ...statement, generated }
  })
