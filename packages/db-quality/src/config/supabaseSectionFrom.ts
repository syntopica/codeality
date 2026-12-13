import type { SupabaseConfig } from '@/config/SupabaseConfig.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'

export const supabaseSectionFrom = (
  raw: Record<string, unknown>,
): SupabaseConfig => {
  const migrations = raw['migrations']
  if (typeof migrations !== 'string')
    throw new ConfigError('supabase.migrations must be a string')
  const appliedThrough = raw['appliedThrough']
  if (appliedThrough === undefined) return { migrations }
  if (typeof appliedThrough !== 'string' || !/^\d+$/.test(appliedThrough))
    throw new ConfigError(
      'supabase.appliedThrough must be a migration version made of digits, such as "20261212130000"',
    )
  return { migrations, appliedThrough }
}
