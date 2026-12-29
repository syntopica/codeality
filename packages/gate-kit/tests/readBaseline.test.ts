import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { ConfigError } from '../src/ConfigError.js'
import { readBaseline } from '../src/readBaseline.js'

const FILE = '.baseline.json'

describe('readBaseline', () => {
  it.each([
    ['<<<<<<< HEAD\n{}\n', `${FILE} is not valid JSON`],
    ['null', `${FILE} is not a version 1 baseline`],
  ])('raises a configuration error that names the file', (content, message) => {
    const root = mkdtempSync(join(tmpdir(), 'gk-read-'))
    writeFileSync(join(root, FILE), content)
    const read = () => readBaseline(root, FILE, 't')
    expect(read).toThrow(ConfigError)
    expect(read).toThrow(message)
  })
})
