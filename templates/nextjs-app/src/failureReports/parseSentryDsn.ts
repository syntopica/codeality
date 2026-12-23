import type { SentryEndpoint } from './SentryEndpoint'

/** Null when reporting is not configured or the DSN cannot be read. */
export function parseSentryDsn(dsn: string | undefined): SentryEndpoint | null {
  if (!dsn || !URL.canParse(dsn)) return null
  const { protocol, host, username, pathname } = new URL(dsn)
  const project = pathname.slice(1)
  if (!username || !project) return null
  return { url: `${protocol}//${host}/api/${project}/envelope/`, key: username }
}
