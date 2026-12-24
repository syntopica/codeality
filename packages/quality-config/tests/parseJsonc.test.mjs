import { expect, it } from 'vitest'

import { parseJsonc } from '../bin/parseJsonc.mjs'

it('keeps globs, URLs and commas that sit inside strings', () => {
  const text = `{
    // a comment, with "quotes"
    "$schema": "https://example.com/schema", /* block */
    "paths": { "@/*": ["./src/*"], "~/*": ["./app/*"], },
    "odd": "a,]\\"//b",
  }`
  expect(parseJsonc(text)).toEqual({
    $schema: 'https://example.com/schema',
    paths: { '@/*': ['./src/*'], '~/*': ['./app/*'] },
    odd: 'a,]"//b',
  })
})
