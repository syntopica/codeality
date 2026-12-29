import { describe, expect, it } from 'vitest'

import { hasJob } from '../../src/estate/hasJob.mjs'

describe('hasJob', () => {
  it.each([
    'jobs:\n    dart:\n        runs-on: ubuntu-latest\n',
    'jobs:\n  dart: # the gate\n    runs-on: ubuntu-latest\n',
    'jobs: { dart: { runs-on: ubuntu-latest } }\n',
  ])('finds the job in %j', (workflow) => {
    expect(hasJob(workflow, 'dart')).toBe(true)
  })

  it.each([
    'jobs:\n  go:\n    steps:\n      - run: |\n          dart:\n',
    'jobs:\n  dart:\n\t- broken',
  ])('does not find one in %j', (workflow) => {
    expect(hasJob(workflow, 'dart')).toBe(false)
  })
})
