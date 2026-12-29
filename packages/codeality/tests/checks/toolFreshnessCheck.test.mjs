import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { toolFreshnessCheck } from '../../src/checks/toolFreshnessCheck.mjs'
import { applyEdit } from '../../src/install/applyEdit.mjs'

const LATEST = {
  'python syntopica-codeality-py': '0.4.0',
  'dart codeality_lints': '0.1.0',
  'dart codeality_dart': '0.2.0',
  'go github.com/syntopica/codeality/packages/codeality-go': '0.1.0',
  'swift codeality-swift': '0.2.0',
  'rust cargo-baseline': '0.2.0',
}
const lookup = async (ecosystem, name) => {
  const version = LATEST[`${ecosystem} ${name}`]
  return version
    ? { version, source: 'registry', status: 'ok' }
    : { version: null, source: 'catalog', status: 'unknown', reason: 'offline' }
}
const project = async (ecosystem, files) => {
  const root = await mkdtemp(join(tmpdir(), 'cq-fresh-'))
  for (const [path, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), text)
  }
  return {
    repo: { root },
    project: { path: '.', ecosystem, adopted: true, abs: root },
    catalogs: { migrations: [] },
    lookup,
  }
}
const brief = (findings) =>
  findings.map((f) => [f.subject, f.level, f.status ?? 'open'])
const workflow = (run) =>
  `on: push\njobs:\n  gate:\n    runs-on: ubuntu-latest\n    steps:\n      - run: ${run}\n`

describe('tool:freshness', () => {
  it('python: a lock pin older than PyPI is a warning', async () => {
    const ctx = await project('python', {
      'uv.lock':
        'version = 1\n\n[[package]]\nname = "syntopica-codeality-py"\nversion = "0.3.0"\n',
    })
    const findings = await toolFreshnessCheck('python').inspect(ctx)
    expect(brief(findings)).toEqual([
      ['syntopica-codeality-py', 'warn', 'open'],
    ])
    expect(findings[0]).toMatchObject({
      actual: 'pinned 0.3.0',
      expected: '0.4.0',
    })
  })

  it('python: a migration record between the pin and latest makes it an error', async () => {
    const ctx = await project('python', {
      'uv.lock':
        '[[package]]\nname = "syntopica-codeality-py"\nversion = "0.3.0"\n',
    })
    const withRecord = {
      ...ctx,
      catalogs: {
        migrations: [
          {
            id: 'py-0.4.0',
            package: 'syntopica-codeality-py',
            version: '0.4.0',
          },
        ],
      },
    }
    expect(
      brief(await toolFreshnessCheck('python').inspect(withRecord)),
    ).toEqual([['syntopica-codeality-py', 'error', 'open']])
  })

  it('dart: both pins, the current one silent', async () => {
    const ctx = await project('dart', {
      'pubspec.yaml': 'name: x\ndev_dependencies:\n  codeality_lints: ^0.1.0\n',
      '.github/workflows/codeality.yml': workflow(
        'dart pub global activate codeality_dart 0.1.0',
      ),
    })
    ctx.repo.root = ctx.project.abs
    expect(brief(await toolFreshnessCheck('dart').inspect(ctx))).toEqual([
      ['codeality_dart', 'warn', 'open'],
    ])
  })

  it('dart: rewrites a quoted activation as the plain new version', async () => {
    const line = 'dart pub global activate codeality_dart'
    const text = workflow(`${line} "^0.1.0"`)
    const ctx = await project('dart', {
      '.github/workflows/codeality.yml': text,
    })
    const check = toolFreshnessCheck('dart')
    const [found] = await check.inspect(ctx)
    const [{ edit }] = await check.plan(ctx, found)
    expect(applyEdit(text, edit)).toEqual({ text: workflow(`${line} 0.2.0`) })
  })

  it('go and swift read the CI install refs', async () => {
    const go = await project('go', {
      '.github/workflows/codeality.yml': workflow(
        'go install github.com/syntopica/codeality/packages/codeality-go/cmd/codeality-go@v0.1.0',
      ),
    })
    expect(await toolFreshnessCheck('go').inspect(go)).toEqual([])
    const swift = await project('swift', {
      '.github/workflows/codeality.yml': `on: push
jobs:
  gate:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v4
        with:
          repository: syntopica/codeality
          ref: codeality-swift-v0.1.0
`,
    })
    expect(brief(await toolFreshnessCheck('swift').inspect(swift))).toEqual([
      ['codeality-swift', 'warn', 'open'],
    ])
  })

  it('a lookup that cannot answer is unknown', async () => {
    const ctx = await project('python', {
      'uv.lock':
        '[[package]]\nname = "syntopica-codeality-py"\nversion = "0.3.0"\n',
    })
    const offline = {
      ...ctx,
      lookup: async () => ({
        version: '0.3.0',
        status: 'unknown',
        reason: 'offline',
      }),
    }
    expect(brief(await toolFreshnessCheck('python').inspect(offline))).toEqual([
      ['syntopica-codeality-py', 'warn', 'unknown'],
    ])
  })

  it('rust: an unpinned install is an error, a commit pin is unknown', async () => {
    const ctx = await project('rust', {
      'baseline.toml': '',
      '.github/workflows/ci.yml': workflow(
        'cargo install --git https://github.com/syntopica/codeality cargo-baseline',
      ),
    })
    expect(brief(await toolFreshnessCheck('rust').inspect(ctx))).toEqual([
      ['cargo-baseline', 'error', 'open'],
    ])
    const rev = await project('rust', {
      'baseline.toml': '',
      '.github/workflows/ci.yml': workflow(
        'cargo install --git https://github.com/syntopica/codeality --rev 7982b96 cargo-baseline',
      ),
    })
    expect(brief(await toolFreshnessCheck('rust').inspect(rev))).toEqual([
      ['cargo-baseline', 'warn', 'unknown'],
    ])
  })
})
