import { dataSourceType } from '@/adapters/soda/dataSourceType.js'

/**
 * The Soda configuration for a database URL. The `sslmode` of a postgres URL is
 * handed over, the last one as in libpq: without it Soda falls back to
 * plaintext on its own.
 */
export const renderSodaConfiguration = (name: string, url: string): string => {
  const type = dataSourceType(url)
  const parsed = new URL(url)
  const sslmode = parsed.searchParams.getAll('sslmode').at(-1)
  const lines = [
    `data_source ${name}:`,
    `  type: ${type}`,
    `  host: ${parsed.hostname}`,
    `  port: ${parsed.port || (type === 'postgres' ? '5432' : '3306')}`,
    `  username: ${decodeURIComponent(parsed.username)}`,
    `  password: ${JSON.stringify(decodeURIComponent(parsed.password))}`,
    `  database: ${parsed.pathname.slice(1)}`,
    ...(type === 'postgres' ? ['  schema: public'] : []),
    ...(type === 'postgres' && sslmode !== undefined
      ? [`  sslmode: ${JSON.stringify(sslmode)}`]
      : []),
  ]
  return `${lines.join('\n')}\n`
}
