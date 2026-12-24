import { describe, expect, it } from 'vitest'

import { checkVersionRanges } from '../src/conformance/checkVersionRanges.mjs'

const VERSIONS = { '@syntopica/prettier-config': '^0.2.0' }

describe('checkVersionRanges', () => {
  it('passes a range at or above the pin', () => {
    const deps = { '@syntopica/prettier-config': '^0.2.0' }
    expect(checkVersionRanges({ deps, versions: VERSIONS })).toEqual([])
  })

  // Thirteen repositories sat here, and no update tool could move them: a
  // caret on a 0.x line is locked to the minor.
  it('errors on a 0.x range that can never resolve the pin', () => {
    const deps = { '@syntopica/prettier-config': '^0.1.2' }
    const [finding] = checkVersionRanges({ deps, versions: VERSIONS })
    expect(finding.level).toBe('error')
    expect(finding.detail).toContain('locked to the minor')
    expect(finding.fix).toEqual({
      kind: 'set-dependency',
      name: '@syntopica/prettier-config',
      value: '^0.2.0',
    })
  })

  it('only warns when a plain install would close the gap', () => {
    const versions = { '@syntopica/eslint-config': '^0.7.3' }
    const deps = { '@syntopica/eslint-config': '^0.7.0' }
    const [finding] = checkVersionRanges({ deps, versions })
    expect(finding.level).toBe('warn')
  })

  it('ignores a package the project does not install', () => {
    expect(checkVersionRanges({ deps: {}, versions: VERSIONS })).toEqual([])
  })

  it('ignores a workspace link, which is a choice rather than drift', () => {
    const deps = { '@syntopica/prettier-config': 'workspace:*' }
    expect(checkVersionRanges({ deps, versions: VERSIONS })).toEqual([])
  })

  it.each([
    'git+https://example.com/prettier-config.git#v0.1.0',
    'file:../vendor/prettier-config-0.1.0.tgz',
    'npm:@myfork/prettier-config@0.1.0',
    '0.1.0 - 0.3.2',
    '^0.1.0 || ^0.2.0',
    '*',
  ])('leaves %s alone', (specifier) => {
    const deps = { '@syntopica/prettier-config': specifier }
    expect(checkVersionRanges({ deps, versions: VERSIONS })).toEqual([])
  })

  it('reports a union that does not admit the pin', () => {
    const deps = { '@syntopica/prettier-config': '^0.0.9 || ^0.1.0' }
    const [finding] = checkVersionRanges({ deps, versions: VERSIONS })
    expect(finding.level).toBe('error')
  })

  it('does not call another major within range', () => {
    const [finding] = checkVersionRanges({
      deps: { '@syntopica/prettier-config': '^1.0.0' },
      versions: { '@syntopica/prettier-config': '^2.0.0' },
    })
    expect(finding.level).toBe('warn')
    expect(finding.detail).toContain('Another major')
  })
})
