import { FILTER_METHODS } from '@/postgrest/FILTER_METHODS.js'
import type { PostgrestCall } from '@/postgrest/PostgrestCall.js'

/** The column of the table itself that a call filters, lower-cased as the migrations are read; undefined when it is not a literal, or of an embedded table. */
export const filteredColumn = ({
  name,
  args: [column],
}: PostgrestCall): string | undefined =>
  FILTER_METHODS.has(name) &&
  column !== undefined &&
  column !== '?' &&
  !column.includes('.')
    ? column.toLowerCase()
    : undefined
