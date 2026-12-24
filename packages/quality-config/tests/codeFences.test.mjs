import { expect, it } from 'vitest'

import { parseChangelog } from '../bin/parseChangelog.mjs'
import { splitActionRequired } from '../bin/splitActionRequired.mjs'

const BODY = [
  '### Action required',
  '',
  '```sh',
  '# first, install',
  '## 9.9.9',
  'pnpm install',
  '```',
  '',
  'Then commit.',
  '',
  '### Fixed',
  '',
  '- A bug.',
].join('\n')

it('keeps a commented command inside the action it belongs to', () => {
  const { action, rest } = splitActionRequired(BODY)
  expect(action).toContain('pnpm install')
  expect(action).toContain('Then commit.')
  expect(rest).toBe('### Fixed\n\n- A bug.')
})

it('reads no release heading inside a code fence', () => {
  expect(parseChangelog(`## 1.0.0\n\n${BODY}\n`)).toEqual([
    { version: '1.0.0', body: BODY },
  ])
})
