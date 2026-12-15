import { describe, expect, it } from 'vitest'

import { renderHuman } from '../../src/doctor/renderHuman.mjs'
import { finding } from './finding.mjs'

describe('renderHuman', () => {
  it('groups by repository then project, waived findings last with reason', () => {
    const text = renderHuman([
      finding({
        project: 'apps/web',
        id: 'gate:knip',
        expected: 'knip in check:ci',
        fix: { kind: 'manual', text: 'Add pnpm knip.' },
        evidence: [{ path: 'package.json', line: 3 }],
      }),
      finding({ project: '.', ecosystem: 'python', id: 'py:gate' }),
      finding({
        project: '.',
        ecosystem: 'python',
        id: 'py:lock',
        status: 'waived',
        waiver: { reason: 'pinned on purpose', expires: null },
      }),
    ])
    expect(text).toBe(
      [
        'repo',
        '  . (python)',
        '    FAIL  py:gate  knip is never invoked',
        '    waived:',
        '      py:lock  pinned on purpose',
        '  apps/web (npm)',
        '    FAIL  gate:knip  knip is never invoked',
        '          expected: knip in check:ci',
        '          at package.json:3',
        '          fix: Add pnpm knip.',
        '',
      ].join('\n'),
    )
  })

  it('names the subject and the status when it is not open', () => {
    const text = renderHuman([
      finding({ subject: 'lint', status: 'blocked', actual: 'blocked by x' }),
    ])
    expect(text).toContain('    FAIL  gate:knip lint (blocked)  blocked by x')
  })

  it('keeps two ecosystems at the same path in separate groups', () => {
    const text = renderHuman([
      finding({ ecosystem: 'npm', id: 'b' }),
      finding({ ecosystem: 'python', id: 'a' }),
      finding({ ecosystem: 'npm', id: 'c' }),
    ])
    expect(text).toBe(
      [
        'repo',
        '  . (npm)',
        '    FAIL  b  knip is never invoked',
        '    FAIL  c  knip is never invoked',
        '  . (python)',
        '    FAIL  a  knip is never invoked',
        '',
      ].join('\n'),
    )
  })
})
