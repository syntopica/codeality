import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { detectKysely } from '@/config/detectKysely.js'
import { detectPrismaSchema } from '@/config/detectPrismaSchema.js'
import { findSqliteFiles } from '@/config/findSqliteFiles.js'
import { gitIgnoredPaths } from '@/config/gitIgnoredPaths.js'
import { hasPostgrestSources } from '@/config/hasPostgrestSources.js'
import { hasSupabaseJsDependency } from '@/config/hasSupabaseJsDependency.js'
import { isDirectory } from '@/config/isDirectory.js'
import { queryRootsOf } from '@/config/queryRootsOf.js'
import type { StackSections } from '@/config/StackSections.js'

export const detectStacks = (root: string): StackSections => {
  const found = findSqliteFiles(root)
  const ignored = gitIgnoredPaths(root, found)
  const sqliteFiles = found.filter((file) => !ignored.has(file))
  const hasDrizzle = ['ts', 'js', 'mjs', 'json'].some((ext) =>
    existsSync(join(root, `drizzle.config.${ext}`)),
  )
  const postgrestRoots = [
    'src',
    'app',
    'server',
    'lib',
    'db',
    'supabase/functions',
  ].filter(
    (name) => isDirectory(join(root, name)) && hasPostgrestSources(root, name),
  )
  const prismaSchema = detectPrismaSchema(root)
  const kysely = detectKysely(root)
  return {
    ...(isDirectory(join(root, 'supabase/migrations'))
      ? { supabase: { migrations: 'supabase/migrations' } }
      : {}),
    ...(prismaSchema === undefined ? {} : { prisma: { schema: prismaSchema } }),
    ...(hasDrizzle
      ? { drizzle: { roots: queryRootsOf(root), objectNames: ['db', 'tx'] } }
      : {}),
    ...(kysely ? { kysely } : {}),
    ...(sqliteFiles.length > 0 ? { sqlite: { files: sqliteFiles } } : {}),
    ...(hasSupabaseJsDependency(root) && postgrestRoots.length > 0
      ? { postgrest: { roots: postgrestRoots } }
      : {}),
  }
}
