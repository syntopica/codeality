import { describe, expect, it } from 'vitest'

import { goConfigCheck } from '../../../src/checks/go/goConfigCheck.mjs'
import { readReference } from '../../../src/config/readReference.mjs'
import { briefFindings } from '../briefFindings.mjs'
import { projectCtx } from '../projectCtx.mjs'

const run = async (files) => goConfigCheck.inspect(await projectCtx(files))
const shipped = await readReference('golangci')

describe('go:config', () => {
  it('passes the shipped config and one that enables everything', async () => {
    expect(await run({ '.golangci.yml': shipped })).toEqual([])
    expect(
      await run({ '.golangci.yaml': 'linters:\n  default: all\n' }),
    ).toEqual([])
  })

  it('reports a linter that is off or disabled', async () => {
    const text = shipped
      .replace('    - gosec\n', '')
      .replace(
        '  enable:\n    # Correct',
        '  disable:\n    - revive\n  enable:\n    # Correct',
      )
    const findings = await run({ '.golangci.yml': text })
    expect(findings.map((finding) => finding.actual)).toEqual([
      'gosec is not enabled',
      'revive is disabled',
    ])
  })

  it('judges the file golangci-lint reads when there are several', async () => {
    const weak = '{"linters":{"default":"none"}}'
    const findings = await run({
      '.golangci.yml': shipped,
      '.golangci.json': weak,
    })
    expect(findings.length).toBeGreaterThan(0)
    expect(findings[0].evidence[0].path).toBe('.golangci.json')
    expect(
      briefFindings(
        await run({ '.golangci.yaml': shipped, '.golangci.toml': '' }),
      ),
    ).toEqual(['golangci warn:unknown'])
  })

  it('reports no config, and does not guess at TOML', async () => {
    expect(briefFindings(await run({}))).toEqual(['golangci error'])
    expect(briefFindings(await run({ '.golangci.toml': '' }))).toEqual([
      'golangci warn:unknown',
    ])
  })
})
