import type { DisableEntry } from '@/config/DisableEntry.js'
import type { KyselyConfig } from '@/config/KyselyConfig.js'
import type { PerfConfig } from '@/config/PerfConfig.js'
import type { PostgrestConfig } from '@/config/PostgrestConfig.js'
import type { SqliteConfig } from '@/config/SqliteConfig.js'
import type { SupabaseConfig } from '@/config/SupabaseConfig.js'

export type DbQualityConfig = {
  schemaVersion: 1 | 2
  supabase?: SupabaseConfig
  prisma?: { schema: string }
  drizzle?: { roots: string[]; objectNames: string[] }
  kysely?: KyselyConfig
  sqlite?: SqliteConfig
  postgrest?: PostgrestConfig
  audit: { inGate: boolean; bloatThreshold: number; soda?: string }
  perf: PerfConfig
  disable: DisableEntry[]
}
