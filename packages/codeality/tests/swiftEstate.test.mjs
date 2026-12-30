import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { beforeEach, describe, expect, it } from 'vitest'

import { findSwiftConsumers } from '../src/estate/findSwiftConsumers.mjs'
import { formatSwiftEstate } from '../src/estate/formatSwiftEstate.mjs'
import { checkSwiftGateJob } from '../src/swift/checkSwiftGateJob.mjs'
import { checkSwiftPin } from '../src/swift/checkSwiftPin.mjs'
import { runSwiftConformance } from '../src/swift/runSwiftConformance.mjs'
import { swiftWorkflowJobId } from '../src/swift/swiftWorkflowJobId.mjs'

const VERSIONS = { 'codeality-swift': '0.1.0' }
const CONFIG = 'schema-version: 1\nroots: [Sources]\n'
const WORKFLOW = `name: codeality
on:
  workflow_call:
jobs:
  swift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          repository: syntopica/codeality
          ref: codeality-swift-v0.1.0
          path: .codeality-swift
`

let root

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'codeality-swift-estate-'))
})

const project = async (path, files) => {
  for (const [name, text] of Object.entries(files)) {
    await mkdir(join(root, path, name, '..'), { recursive: true })
    await writeFile(join(root, path, name), text)
  }
}

describe('findSwiftConsumers', () => {
  it('finds configured projects and skips the tool itself', async () => {
    await project('app', { 'codeality-swift.yaml': CONFIG })
    await project('baseline/packages/codeality-swift', {
      'codeality-swift.yaml': CONFIG,
      'Package.swift':
        'let package = Package(\n    name: "codeality-swift",\n)\n',
    })
    expect((await findSwiftConsumers(root)).map((c) => c.name)).toEqual(['app'])
  })
})

describe('checkSwiftGateJob', () => {
  it('flags a codeality.yml without the swift job', () => {
    const codealityWorkflow = WORKFLOW.replace('  swift:', '  dart:')
    expect(
      checkSwiftGateJob({ codealityWorkflow, jobId: 'swift' }).map((f) => f.id),
    ).toEqual(['swift-gate-job-missing'])
  })

  it('accepts the job init names after the path of a nested project', async () => {
    const missing = async (workflow) => {
      await project('.', {
        '.git/HEAD': '',
        '.github/workflows/codeality.yml': workflow,
      })
      const { findings } = await runSwiftConformance(
        join(root, 'apps/mac'),
        VERSIONS,
      )
      return findings.some(({ id }) => id === 'swift-gate-job-missing')
    }
    await project('apps/mac', { 'codeality-swift.yaml': CONFIG })
    expect(await missing(WORKFLOW.replace('swift:', 'swift-apps-mac:'))).toBe(
      false,
    )
    expect(await missing(WORKFLOW)).toBe(true)
  })
})

// The cases of codeality-swift's own job id tests.
describe('swiftWorkflowJobId', () => {
  const job = (id, path) =>
    `  ${id}:\n    defaults:\n      run:\n        working-directory: ${path}\n`

  it.each([
    ['', 'apps/a_b', 'swift-apps-a-b'],
    ['', '.', 'swift'],
    [job('swift', 'apps/a'), 'apps/a', 'swift'],
    [job('swift-apps-a-b', 'apps/a-b'), 'apps/a/b', 'swift-apps-a-b-2'],
  ])('reads %j and gives %s the id %s', (jobs, path, id) => {
    expect(swiftWorkflowJobId(`jobs:\n${jobs}`, path)).toBe(id)
  })
})

describe('checkSwiftPin', () => {
  it('accepts a release newer than the one this CLI knows', () => {
    const codealityWorkflow = WORKFLOW.replaceAll('v0.1.0', 'v9.9.9')
    expect(checkSwiftPin({ codealityWorkflow, versions: VERSIONS })).toEqual([])
  })

  it('names a stale tag', () => {
    const codealityWorkflow = WORKFLOW.replace('v0.1.0', 'v0.0.9')
    const [finding] = checkSwiftPin({ codealityWorkflow, versions: VERSIONS })
    expect(finding.id).toBe('swift-pin-outdated')
    expect(finding.message).toContain('0.0.9')
  })

  it('reads the ref written before the repository', () => {
    const codealityWorkflow = `${WORKFLOW.replace(
      /( +)(repository: .*)\n( +ref: .*)\n/,
      '$3\n$1$2\n',
    )}      - uses: actions/checkout@v7\n        with:\n          ref: main\n`
    expect(codealityWorkflow.indexOf('ref: codeality')).toBeLessThan(
      codealityWorkflow.indexOf('repository:'),
    )
    expect(checkSwiftPin({ codealityWorkflow, versions: VERSIONS })).toEqual([])
  })

  it('reports a branch ref as not released', () => {
    const codealityWorkflow = WORKFLOW.replace('codeality-swift-v0.1.0', 'main')
    expect(
      checkSwiftPin({ codealityWorkflow, versions: VERSIONS }).map((f) => f.id),
    ).toEqual(['swift-pin-not-released'])
  })

  it('names a stale release whose binary the job downloads', () => {
    const release =
      'https://github.com/syntopica/codeality/releases/download/codeality-swift-v0.0.9'
    const codealityWorkflow = `jobs:
  swift:
    steps:
      - uses: actions/checkout@v7
      - name: Install codeality-swift
        run: |
          curl -O "${release}/$file" -O "${release}/SHA256SUMS"
`
    const findings = checkSwiftPin({ codealityWorkflow, versions: VERSIONS })
    expect(findings.map((f) => f.id)).toEqual(['swift-pin-outdated'])
    expect(findings[0].message).toContain('0.0.9')
  })

  it('reports an old ref in a second job', () => {
    const codealityWorkflow = `jobs:
  build:
    steps:
      - uses: actions/checkout@v4
        with:
          repository: syntopica/codeality
          ref: codeality-swift-v${VERSIONS['codeality-swift']}
  lint:
    steps:
      - uses: actions/checkout@v4
        with:
          repository: syntopica/codeality
          ref: codeality-swift-v0.0.1
`
    const findings = checkSwiftPin({ codealityWorkflow, versions: VERSIONS })
    expect(findings).toHaveLength(1)
    expect(JSON.stringify(findings)).toContain('0.0.1')
  })
})

describe('runSwiftConformance', () => {
  it('reads a wired project as clean', async () => {
    await mkdir(join(root, 'repo', '.git'), { recursive: true })
    await project('repo', {
      '.github/workflows/codeality.yml': WORKFLOW,
      'codeality-swift.yaml': CONFIG,
    })
    const { findings } = await runSwiftConformance(join(root, 'repo'), VERSIONS)
    expect(findings).toEqual([])
  })
})

describe('formatSwiftEstate', () => {
  it('shows one column per class of wiring', () => {
    const table = formatSwiftEstate([
      { name: 'wired', findings: [] },
      { name: 'stale', findings: [{ id: 'swift-pin-outdated' }] },
    ])
    expect(table).toContain('wired       ok     ok     ok')
    expect(table).toContain('stale       ok     ok     FAIL')
    expect(table).toContain('2 Swift projects, 1 fully wired.')
  })
})
