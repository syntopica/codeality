import type { PostgrestChain } from '@/postgrest/PostgrestChain.js'

/** A chain on `public.orders` with the given calls. */
export const chainFixture = (
  calls: PostgrestChain['calls'],
  extra: Partial<PostgrestChain> = {},
): PostgrestChain => ({
  path: 'src/a.ts',
  line: 3,
  root: 'from',
  schema: 'public',
  target: 'orders',
  calls,
  laterCalls: [],
  inLoop: false,
  text: 'supabase.from("orders")',
  ...extra,
})
