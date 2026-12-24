import { KYSELY_NOTICE_PREFIX } from '@/adapters/kysely/KYSELY_NOTICE_PREFIX.js'

// The migrations are loaded twice, so each notice is written twice, and what
// they print themselves goes to the same stream.
/** The compiler's own notices in its stderr, each once. */
export const compileNotices = (stderr: string): string[] => [
  ...new Set(
    stderr.split('\n').filter((line) => line.startsWith(KYSELY_NOTICE_PREFIX)),
  ),
]
