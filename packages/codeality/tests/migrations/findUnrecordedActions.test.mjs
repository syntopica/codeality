import { describe, expect, it } from 'vitest'

import { findUnrecordedActions } from '../../src/migrations/findUnrecordedActions.mjs'

const CHANGELOG = `# Changelog

A release that needs work says so under \`### Action required\`.

## Unreleased

### Action required

- Not released yet.

## [0.9.0] - 2026-12-20

### Action required

- Rename the config.

## 0.8.1

### Fixed

- Nothing to do.

## 0.8.0

### Action required

- Run check.
`

describe('findUnrecordedActions', () => {
  it('lists released Action required sections without a record', () => {
    const records = [
      { id: 'x-0.8.0', package: '@syntopica/x', version: '0.8.0' },
    ]
    expect(
      findUnrecordedActions(
        [{ package: '@syntopica/x', changelog: CHANGELOG }],
        records,
      ),
    ).toEqual([{ package: '@syntopica/x', version: '0.9.0' }])
  })
})
