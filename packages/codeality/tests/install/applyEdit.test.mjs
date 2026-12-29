import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

import { applyEdit } from '../../src/install/applyEdit.mjs'
import { contentHash } from '../../src/install/contentHash.mjs'

const manifest =
  '{\n  "scripts": {\n    "lint": "eslint ."\n  },\n  "devDependencies": {\n    "@syntopica/test-quality": "^0.7.0"\n  }\n}\n'

describe('contentHash', () => {
  it('is the sha256 of the text, and null for an absent file', () => {
    expect(contentHash('a')).toMatch(/^[\da-f]{64}$/)
    expect(contentHash('a')).not.toBe(contentHash('b'))
    expect(contentHash(null)).toBeNull()
  })
})

describe('applyEdit', () => {
  it('creates an absent file and refuses an existing one', () => {
    const edit = { type: 'create', content: 'x\n' }
    expect(applyEdit(null, edit)).toEqual({ text: 'x\n' })
    expect(applyEdit('', edit)).toEqual({ conflict: 'already exists' })
  })

  it('sets an absent JSON key', () => {
    const result = applyEdit(manifest, {
      type: 'json-set',
      pointer: ['scripts', 'knip'],
      value: 'knip',
      owned: false,
    })
    expect(JSON.parse(result.text).scripts).toEqual({
      lint: 'eslint .',
      knip: 'knip',
    })
  })

  it('edits a JSON file that starts with a byte order mark', () => {
    const { text } = applyEdit(`\uFEFF${manifest}`, {
      type: 'json-set',
      pointer: ['scripts', 'knip'],
      value: 'knip',
      owned: false,
    })
    expect(text.startsWith('\uFEFF{')).toBe(true)
    expect(JSON.parse(text.slice(1)).scripts.knip).toBe('knip')
  })

  it('does not take a version for the start of a longer one', () => {
    const edit = { type: 'replace', pairs: [['go@v0.1.1', 'go@v0.1.10']] }
    const after = 'go@v0.1.10\ngo@v0.1.10.\n'
    expect(applyEdit('go@v0.1.1\ngo@v0.1.10.\n', edit).text).toBe(after)
    expect(applyEdit(after, edit).text).toBe(after)
    expect(applyEdit('go@v0.1.2\n', edit)).toEqual({
      conflict: 'go@v0.1.1 not found',
    })
  })

  it('allows an install script once, beside the ones already allowed', () => {
    const allow = (text) =>
      applyEdit(text, { type: 'allow-build', name: 'lefthook' }).text
    expect(allow(null)).toBe('allowBuilds:\n  lefthook: true\n')
    expect(allow('packages:\n  - apps/*\n')).toBe(
      'packages:\n  - apps/*\n\nallowBuilds:\n  lefthook: true\n',
    )
    expect(allow('allowBuilds: # vetted\n  esbuild: true\n')).toBe(
      'allowBuilds: # vetted\n  lefthook: true\n  esbuild: true\n',
    )
    const refused = 'allowBuilds:\n  lefthook: false\n'
    expect(allow(refused)).toBe(refused)
    const older = 'onlyBuiltDependencies:\n  - esbuild\n'
    expect(allow(older)).toBe(older)
  })

  it('indents the allowance as the entries already there', () => {
    const { text } = applyEdit(
      'allowBuilds:\n    # vetted\n    esbuild: true\n',
      { type: 'allow-build', name: 'lefthook' },
    )
    expect(parse(text).allowBuilds).toEqual({ lefthook: true, esbuild: true })
  })

  it('adds a key without laying out its neighbours again', () => {
    const text = '{\n  "vulnerabilityAlerts": { "labels": ["security"] }\n}\n'
    const add = (pointer) =>
      applyEdit(text, {
        type: 'json-set',
        pointer,
        value: '3 days',
        owned: false,
      }).text
    expect(add(['minimumReleaseAge'])).toBe(
      text.replace('] }\n', '] },\n  "minimumReleaseAge": "3 days"\n'),
    )
    expect(add(['npm', 'minimumReleaseAge'])).toBe(
      text.replace(
        '] }\n',
        '] },\n  "npm": {\n    "minimumReleaseAge": "3 days"\n  }\n',
      ),
    )
    expect(
      JSON.parse(add(['vulnerabilityAlerts', 'minimumReleaseAge'])),
    ).toEqual({
      vulnerabilityAlerts: {
        labels: ['security'],
        minimumReleaseAge: '3 days',
      },
    })
  })

  it('leaves the text alone when the key already has the value', () => {
    expect(
      applyEdit(manifest, {
        type: 'json-set',
        pointer: ['scripts', 'lint'],
        value: 'eslint .',
        owned: false,
      }),
    ).toEqual({ text: manifest })
  })

  it('reports a different value it does not own as a conflict', () => {
    expect(
      applyEdit(manifest, {
        type: 'json-set',
        pointer: ['scripts', 'lint'],
        value: 'eslint . --max-warnings 0',
        owned: false,
      }),
    ).toEqual({
      conflict: 'scripts.lint is "eslint ."',
      proposed: '"eslint . --max-warnings 0"',
    })
  })

  it('replaces a value it owns', () => {
    const result = applyEdit(manifest, {
      type: 'json-set',
      pointer: ['devDependencies', '@syntopica/test-quality'],
      value: '^0.8.2',
      owned: true,
    })
    expect(result.text).toBe(manifest.replace('^0.7.0', '^0.8.2'))
  })

  it('reports a missing or unparsable JSON file', () => {
    const edit = { type: 'json-set', pointer: ['a'], value: 1, owned: false }
    expect(applyEdit(null, edit)).toEqual({ conflict: 'file is missing' })
    expect(applyEdit('{', edit)).toEqual({ conflict: 'not valid JSON' })
  })

  it('inserts after an anchor once', () => {
    const edit = {
      type: 'insert-after',
      pattern: String.raw`coverage:\s*\{\n`,
      content: '      thresholds: {},\n',
    }
    const text = 'test: {\n    coverage: {\n      provider: "v8",\n    },\n}\n'
    const { text: patched } = applyEdit(text, edit)
    expect(patched).toBe(
      'test: {\n    coverage: {\n      thresholds: {},\n      provider: "v8",\n    },\n}\n',
    )
    expect(applyEdit(patched, edit)).toEqual({ text: patched })
    expect(applyEdit('nothing here\n', edit)).toEqual({
      conflict: 'anchor not found',
    })
    expect(applyEdit(null, edit)).toEqual({ conflict: 'file is missing' })
  })
})
