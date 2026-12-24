import { BOUNDING_METHODS } from '@/postgrest/BOUNDING_METHODS.js'
import type { PostgrestCall } from '@/postgrest/PostgrestCall.js'

/** True when a call caps the rows of the query itself; a limit or range that names a referenced table caps only the embedded rows. */
export const capsRows = ({ name, args }: PostgrestCall): boolean => {
  const options = { limit: args[1], range: args[2] }[name]
  return (
    BOUNDING_METHODS.has(name) &&
    !/[{,](?:referencedTable|foreignTable):[^?]/.test(options ?? '')
  )
}
