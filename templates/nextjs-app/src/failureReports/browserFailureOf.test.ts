import { expect, it } from 'vitest'

import { browserFailureOf } from './browserFailureOf'

const page =
  'https://app.example/api/ana/Zx81-secretTOKEN_9?email=ana@example.com#x'
const chunk = 'https://app.example/_next/static/chunks/0a~b_c.js'

const failed = (stack: string, name = 'TypeError'): Error =>
  Object.assign(new Error('Ana Perez B12345678'), { name, stack })

it('reads a Chrome stack and sends no message, token or query', () => {
  expect(
    browserFailureOf(
      failed(
        `TypeError: Ana Perez B12345678\n    at async save (${chunk}?dpl=1:1:20)\n    at ${chunk}:3:4\n    at https://cdn.example/x.js:1:1`,
      ),
      page,
    ),
  ).toEqual({
    type: 'TypeError',
    route: '/api/*/*',
    frames: [
      { file: '_next/static/chunks/0a~b_c.js', line: 1, column: 20 },
      { file: '_next/static/chunks/0a~b_c.js', line: 3, column: 4 },
    ],
  })
})

it('reads a Firefox or Safari stack', () => {
  expect(
    browserFailureOf(failed(`save@${chunk}:1:20\n@${chunk}:3:4\n`), page)
      ?.frames,
  ).toHaveLength(2)
})

it.each([
  'TypeError: x\n    at a (chrome-extension://abc/_next/static/a.js:1:2)',
  'a@moz-extension://abc/content.js:1:2',
  'TypeError: x\n    at https://other.example/_next/static/a.js:1:2',
  `TypeError: failed to load ${chunk}:1:2`,
])('ignores the stack %j', (stack) => {
  expect(browserFailureOf(failed(stack), page)).toBeNull()
})

it('ignores a value that is not an error', () => {
  expect(browserFailureOf('Ana Perez', page)).toBeNull()
})

it('replaces an error name that is not a plain word and caps the frames', () => {
  const failure = browserFailureOf(
    failed(`x\n${`    at ${chunk}:1:2\n`.repeat(50)}`, 'Ana Perez'),
    page,
  )
  expect(failure?.type).toBe('Error')
  expect(failure?.frames).toHaveLength(20)
})
