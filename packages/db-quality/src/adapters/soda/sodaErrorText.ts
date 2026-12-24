import type { SodaLog } from '@/adapters/soda/SodaLog.js'

/** What Soda logged as errors, as one line of at most 500 characters for a message, with each of `secrets` replaced; empty when it logged none. */
export const sodaErrorText = (logs: SodaLog[], secrets: string[]): string => {
  const text = logs
    .filter((log) => log.level === 'error')
    .map((log) => log.message.trim())
    .join('; ')
  return secrets
    .filter((secret) => secret !== '')
    .reduce((shown, secret) => shown.replaceAll(secret, '***'), text)
    .replaceAll(/\s+/g, ' ')
    .slice(0, 500)
}
