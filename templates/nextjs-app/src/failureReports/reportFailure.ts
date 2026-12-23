import { failureEventOf } from './failureEventOf'
import type { FailureReport } from './FailureReport'
import { isRepeatedFailure } from './isRepeatedFailure'
import { parseSentryDsn } from './parseSentryDsn'

/**
 * Sends one reduced event to Sentry, or to a service that reads its envelopes.
 * Does nothing without SENTRY_DSN, and never throws: reporting a failure must
 * not cause another one. Call it from a server or a queue worker.
 */
export async function reportFailure(report: FailureReport): Promise<void> {
  try {
    // Read here and not in src/env.ts, where a bad DSN would stop the app.
    const endpoint = parseSentryDsn(process.env.SENTRY_DSN)
    if (!endpoint) return
    const now = new Date()
    const event = failureEventOf(report, process.env.SENTRY_RELEASE, now)
    const key = [
      report.surface,
      event.transaction,
      report.operation,
      event.exception.values[0]?.type,
      event.tags.code,
    ].join('|')
    if (isRepeatedFailure(key, now)) return
    const response = await fetch(endpoint.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_client=failure-reports/1.0, sentry_key=${endpoint.key}`,
      },
      body: [{ event_id: event.event_id }, { type: 'event' }, event]
        .map((part) => JSON.stringify(part))
        .join('\n'),
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok)
      console.error(`[failure-report] rejected: ${String(response.status)}`)
  } catch {
    console.error('[failure-report] not sent')
  }
}
