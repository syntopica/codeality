import { BARE_MONEY_COLUMN_PATTERN } from '@/adapters/kysely/rules/BARE_MONEY_COLUMN_PATTERN.js'
import { columnDefinitions } from '@/adapters/kysely/rules/columnDefinitions.js'
import { MONEY_COLUMN_PATTERN } from '@/adapters/kysely/rules/MONEY_COLUMN_PATTERN.js'

// Kysely's schema builder quotes every name; raw SQL normally does not.
/** `column -> type` for every money-named column the SQL types as a float or an unscaled decimal. */
export const moneyColumnTypes = (sql: string): Map<string, string> =>
  new Map(
    [
      ...sql.matchAll(MONEY_COLUMN_PATTERN),
      ...columnDefinitions(sql).map((definition) =>
        BARE_MONEY_COLUMN_PATTERN.exec(definition),
      ),
    ].flatMap((match) => {
      const [, column, type, scale] = match ?? []
      const decimal = /^(?:numeric|decimal)$/i.test(type ?? '')
      return column === undefined ||
        type === undefined ||
        (decimal && scale !== undefined)
        ? []
        : [[column, type.toLowerCase()] as const]
    }),
  )
