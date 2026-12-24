import type { StackSections } from '@/config/StackSections.js'

/** Why the static check has nothing to judge; undefined when at least one stack is configured. A clean result with no stack is not a verdict on the project. */
export const noStackNotice = ({
  supabase,
  prisma,
  drizzle,
  kysely,
  sqlite,
  postgrest,
}: StackSections): string | undefined =>
  (supabase ?? prisma ?? drizzle ?? kysely ?? sqlite ?? postgrest)
    ? undefined
    : 'no stack is configured (supabase, prisma, drizzle, kysely, sqlite or postgrest), so check has nothing to run'
