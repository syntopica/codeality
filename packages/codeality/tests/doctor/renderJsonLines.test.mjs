import { describe, expect, it } from 'vitest'

import { renderJsonLines } from '../../src/doctor/renderJsonLines.mjs'
import { finding } from './finding.mjs'

describe('renderJsonLines', () => {
  it('json lines: one object per line, schemaVersion 1, sorted', () => {
    const a = finding({ id: 'gate:audit' })
    const b = finding({ id: 'gate:knip' })
    const out = renderJsonLines([b, a]).trimEnd().split('\n').map(JSON.parse)
    expect(out.map((x) => x.id)).toEqual([a.id, b.id])
    expect(out.every((x) => x.schemaVersion === 1)).toBe(true)
  })

  it('orders by repo, project, severity, id and subject', () => {
    const rows = [
      finding({ repo: 'b' }),
      finding({ repo: 'a', severity: 'info' }),
      finding({ repo: 'a', severity: 'error', subject: 'z' }),
      finding({ repo: 'a', severity: 'error', subject: 'y' }),
      finding({ repo: 'a', severity: 'warn' }),
    ]
    const out = renderJsonLines(rows).trimEnd().split('\n').map(JSON.parse)
    expect(out.map((x) => `${x.repo}/${x.severity}/${x.subject}`)).toEqual([
      'a/error/y',
      'a/error/z',
      'a/warn/null',
      'a/info/null',
      'b/error/null',
    ])
  })

  it('prints nothing for no findings', () => {
    expect(renderJsonLines([])).toBe('')
  })
})
