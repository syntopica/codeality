import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { stripBom } from '../config/stripBom.mjs'

import { isIsoDate } from './isIsoDate.mjs'

const FILE = 'baseline.exceptions.json'

/**
 * Documented deviations from the baseline, read from `baseline.exceptions.json`.
 *
 * Shape: `{ "<finding id>": { "reason": "...", "expires": "YYYY-MM-DD" } }`.
 *
 * `reason` is required. An exception without one is rejected rather than
 * honoured, because a silent waiver and a missing gate are the same thing from
 * outside - the whole point of the file is that the deviation stays visible in
 * review instead of being absent from the report.
 *
 * `expires` is optional and, when present, enforced: a stale waiver becomes a
 * finding of its own. That is the difference between this file and the prose
 * exceptions that accumulated in TODO.md, where nothing ever re-checked them.
 *
 * A value may also be an array of entries, and an entry may name a `project`
 * (path relative to the repository) and a `subject` to waive one occurrence
 * rather than every finding with that id. `waivers` lists every valid entry
 * with its scope for `doctor`; `waived` keeps the legacy one-per-id map of
 * unscoped entries that `create-baseline --check` reads.
 */
export async function loadExceptions(root, today) {
  let raw
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    raw = await readFile(resolve(root, FILE), 'utf8')
  } catch {
    return { waived: new Map(), waivers: [], findings: [] }
  }

  let parsed
  try {
    parsed = JSON.parse(stripBom(raw))
  } catch (error) {
    return {
      waived: new Map(),
      waivers: [],
      findings: [
        {
          id: 'exceptions',
          level: 'error',
          message: `${FILE} is not valid JSON`,
          detail: String(error.message),
        },
      ],
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      waived: new Map(),
      waivers: [],
      findings: [
        {
          id: 'exceptions',
          level: 'error',
          message: `${FILE} is not an object of waivers by finding id`,
          detail: `Write {"<finding id>": {"reason": "..."}}; it holds ${JSON.stringify(parsed)?.slice(0, 40)}.`,
        },
      ],
    }
  }

  const waived = new Map()
  const waivers = []
  const findings = []

  const entries = Object.entries(parsed).flatMap(([id, value]) =>
    (Array.isArray(value) ? value : [value]).map((entry) => [id, entry]),
  )
  for (const [id, entry] of entries) {
    if (!entry?.reason) {
      findings.push({
        id: `exceptions:${id}`,
        level: 'error',
        message: `waiver for \`${id}\` has no reason`,
        detail:
          'An undocumented waiver is indistinguishable from a missing gate.',
      })
      continue
    }
    if (entry.expires != null && !isIsoDate(entry.expires)) {
      findings.push({
        id: `exceptions:${id}`,
        level: 'error',
        message: `waiver for \`${id}\` has an invalid expires: ${JSON.stringify(entry.expires)}`,
        detail: 'Write the date as YYYY-MM-DD, or remove expires.',
      })
      continue
    }
    if (entry.expires && entry.expires < today) {
      findings.push({
        id: `exceptions:${id}`,
        level: 'error',
        message: `waiver for \`${id}\` expired on ${entry.expires}`,
        detail: `Reason given: ${entry.reason}. Re-check it, then renew or remove it.`,
      })
      continue
    }
    waivers.push({
      id,
      reason: entry.reason,
      expires: entry.expires ?? null,
      project: entry.project ?? null,
      subject: entry.subject ?? null,
    })
    if (entry.project == null && entry.subject == null) waived.set(id, entry)
  }

  return { waived, waivers, findings }
}
