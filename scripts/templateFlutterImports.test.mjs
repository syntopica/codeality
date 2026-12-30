/* eslint-disable security/detect-non-literal-fs-filename -- every path is under templates/flutter-app */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const template = new URL('../templates/flutter-app/', import.meta.url)

// Flutter 3.50 deprecates them, and the gate fails on an info.
test('the flutter-app template imports no deprecated Flutter library', () => {
  for (const folder of ['lib/', 'test/']) {
    for (const name of readdirSync(new URL(folder, template))) {
      const source = readFileSync(new URL(folder + name, template), 'utf8')
      assert.doesNotMatch(
        source,
        /package:flutter\/(?:material|cupertino)\.dart/,
        name,
      )
    }
  }
})
