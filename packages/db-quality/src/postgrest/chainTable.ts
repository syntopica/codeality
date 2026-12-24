import type { PostgrestChain } from '@/postgrest/PostgrestChain.js'

/** The qualified table a chain reads, as the migrations name it. */
export const chainTable = ({ schema, target }: PostgrestChain): string =>
  `${schema}.${target}`
