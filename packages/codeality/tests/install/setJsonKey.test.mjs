import { describe, expect, it } from 'vitest'

import { setJsonKey } from '../../src/install/setJsonKey.mjs'

describe('setJsonKey', () => {
  it('adds a key and keeps two-space indentation and the final newline', () => {
    const text =
      '{\n  "name": "x",\n  "scripts": {\n    "lint": "eslint ."\n  }\n}\n'
    expect(setJsonKey(text, ['scripts', 'knip'], 'knip')).toBe(
      '{\n  "name": "x",\n  "scripts": {\n    "lint": "eslint .",\n    "knip": "knip"\n  }\n}\n',
    )
  })

  it('keeps tab indentation', () => {
    const text = '{\n\t"scripts": {\n\t\t"lint": "eslint ."\n\t}\n}\n'
    expect(setJsonKey(text, ['scripts', 'knip'], 'knip')).toBe(
      '{\n\t"scripts": {\n\t\t"lint": "eslint .",\n\t\t"knip": "knip"\n\t}\n}\n',
    )
  })

  it('keeps four spaces, CRLF and a missing final newline', () => {
    const text =
      '{\r\n    "scripts": {\r\n        "lint": "eslint ."\r\n    }\r\n}'
    expect(setJsonKey(text, ['scripts', 'knip'], 'knip')).toBe(
      '{\r\n    "scripts": {\r\n        "lint": "eslint .",\r\n        "knip": "knip"\r\n    }\r\n}',
    )
  })

  it('creates the parent object of a key', () => {
    expect(
      setJsonKey('{\n  "name": "x"\n}\n', ['scripts', 'knip'], 'knip'),
    ).toBe('{\n  "name": "x",\n  "scripts": {\n    "knip": "knip"\n  }\n}\n')
  })
})
