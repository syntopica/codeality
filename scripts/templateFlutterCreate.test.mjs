/* eslint-disable security/detect-non-literal-fs-filename -- the path is templates/README.md */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// Without --empty, Flutter writes a widget test for a counter app.
test('the flutter-app instructions create no sample test', () => {
  const readme = readFileSync(
    new URL('../templates/README.md', import.meta.url),
    'utf8',
  )
  const commands = readme.match(/`flutter create [^`]*`/g)
  assert.ok(commands)
  for (const command of commands) assert.match(command, / --empty /)
})
