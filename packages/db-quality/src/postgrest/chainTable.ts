import type { PostgrestChain } from '@/postgrest/PostgrestChain.js'

/** The qualified table a chain reads, lower-cased as the migrations are read. */
export const chainTable = ({ schema, target }: PostgrestChain): string =>
  `${schema}.${target}`.toLowerCase()
