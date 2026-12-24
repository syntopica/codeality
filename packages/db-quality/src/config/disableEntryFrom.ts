import type { DisableEntry } from '@/config/DisableEntry.js'
import { disableSubjectFrom } from '@/config/disableSubjectFrom.js'
import { LEGACY_DISABLE_REASON } from '@/config/LEGACY_DISABLE_REASON.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'
import { rejectUnknownKeys } from '@syntopica/gate-kit/rejectUnknownKeys'

/** One raw `disable` entry, validated against its schemaVersion's shape. */
export const disableEntryFrom = (
  raw: unknown,
  schemaVersion: 1 | 2,
): DisableEntry => {
  if (typeof raw === 'string') {
    if (schemaVersion === 1) return { code: raw, reason: LEGACY_DISABLE_REASON }
    throw new ConfigError(
      `disable entries must be { "code": "${raw}", "reason": "why" } under schemaVersion 2`,
    )
  }
  if (typeof raw !== 'object' || raw === null)
    throw new ConfigError('disable entries must be objects')
  rejectUnknownKeys(
    raw as Record<string, unknown>,
    ['code', 'reason', 'subject'],
    'disable',
  )
  const { code, reason, subject } = raw as Record<string, unknown>
  if (typeof code !== 'string')
    throw new ConfigError('disable code must be a string')
  if (typeof reason !== 'string' || reason.trim() === '')
    throw new ConfigError(`disable reason must not be empty (${code})`)
  const validSubject = disableSubjectFrom(code, subject)
  return validSubject === undefined
    ? { code, reason }
    : { code, reason, subject: validSubject }
}
