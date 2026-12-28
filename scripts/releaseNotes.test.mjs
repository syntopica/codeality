import assert from 'node:assert/strict'
import { test } from 'node:test'

import { releaseNotes } from './releaseNotes.mjs'

const changelog = `# Log

## Unreleased

- Not out.

## 1.1.0

### Action required

Run \`check\` after
upgrading.

- A fix that needs
  two lines.
- Another:

  \`\`\`sh
  ## not a heading
  one
  two
  \`\`\`

## 1.0.0

- First.
`

test('a section keeps its blocks and loses its wrapping', () => {
  assert.equal(
    releaseNotes(changelog, '1.1.0'),
    `### Action required

Run \`check\` after upgrading.

- A fix that needs two lines.
- Another:

  \`\`\`sh
  ## not a heading
  one
  two
  \`\`\``,
  )
})

test('the last section ends with the file, and a missing one is null', () => {
  assert.equal(releaseNotes(changelog, '1.0.0'), '- First.')
  assert.equal(releaseNotes(changelog, '1.0'), null)
})
