import { isStringList } from '@/config/isStringList.js'
import type { PostgrestConfig } from '@/config/PostgrestConfig.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'
import { rejectUnknownKeys } from '@syntopica/gate-kit/rejectUnknownKeys'

export const postgrestSectionFrom = (
  raw: Record<string, unknown>,
): PostgrestConfig => {
  rejectUnknownKeys(raw, ['roots'], 'postgrest')
  const roots = raw['roots']
  if (!isStringList(roots))
    throw new ConfigError('postgrest.roots must be a list of strings')
  if (roots.length === 0)
    throw new ConfigError('postgrest.roots must name at least one directory')
  return { roots }
}
