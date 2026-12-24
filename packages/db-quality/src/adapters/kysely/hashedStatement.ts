import type { KyselyStatement } from '@/adapters/kysely/KyselyStatement.js'

/** What the hash covers of a statement: all of it, except the value of a generated parameter. */
export const hashedStatement = ({
  sql,
  parameters,
  generated = [],
}: KyselyStatement): KyselyStatement => ({
  sql,
  parameters: parameters.map((value, index) =>
    generated.includes(index) ? '(generated)' : value,
  ),
})
