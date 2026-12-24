import type { CliError } from '@/adapters/supabase/CliError.js'

/** What the CLI prints when a command fails; `suggestion` is its own hint at the fix. */
export type CliErrorDocument = {
  _tag: 'Error'
  error: CliError & { suggestion?: string }
}
