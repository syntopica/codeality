import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'

/**
 * Where `ship` puts the clean checkout of a clone. It lives in the user's
 * cache: inside the repository, its own linters and tests would scan it.
 */
export function checkoutPath({ commonDir, env }) {
  const name = basename(dirname(commonDir))
  const id = createHash('sha256').update(commonDir).digest('hex').slice(0, 8)
  const cache = env.XDG_CACHE_HOME || join(env.HOME || homedir(), '.cache')
  return join(cache, 'codeality', 'ship', `${name}-${id}`)
}
