/* eslint-disable security/detect-non-literal-fs-filename -- a committed document */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const document = readFileSync(
  new URL('../docs/standards/quality-gates.md', import.meta.url),
  'utf8',
)

// Each of these repeated a value the code owns, and each went stale.
const STALE = [
  /(?:six|seven) (?:conformance )?(?:checks|packages|published)/,
  /`thresholds\.break` at \d+/,
  /sets\s+`includeEntryExports: true`/,
  /gitleaks-action@v\d+`, full git history/,
]

test('quality-gates.md does not restate what the code owns', () => {
  for (const pattern of STALE) assert.doesNotMatch(document, pattern)
})
