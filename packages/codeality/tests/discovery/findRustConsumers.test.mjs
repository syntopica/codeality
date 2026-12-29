import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { findRustConsumers } from '../../src/discovery/findRustConsumers.mjs'

const repoWith = async (workflow) => {
  const root = await mkdtemp(join(tmpdir(), 'cq-rust-'))
  await mkdir(join(root, '.github/workflows'), { recursive: true })
  await writeFile(join(root, '.github/workflows/ci.yml'), workflow)
  return root
}
const steps = (...runs) =>
  `on: push\njobs:\n  rust:\n    runs-on: ubuntu-latest\n    steps:\n${runs.map((run) => `      - run: ${run}\n`).join('')}`

describe('findRustConsumers', () => {
  it('reads tag, rev, version and unpinned installs with their line', async () => {
    const root = await repoWith(
      steps(
        'cargo install --git https://github.com/syntopica/codeality --tag cargo-baseline-v0.2.0 cargo-baseline --locked',
        'cargo install cargo-baseline --git https://github.com/syntopica/codeality --rev 7982b969ed459d0ab6c3ef7b7974535ffc3cd008 --locked',
        'cargo install cargo-baseline --version 0.3.0',
        'cargo install --git https://github.com/syntopica/codeality cargo-baseline',
        'cargo install cargo-nextest',
      ),
    )
    expect(await findRustConsumers(root)).toEqual([
      {
        workflow: 'ci.yml',
        line: 6,
        pinned: '0.2.0',
        ref: 'cargo-baseline-v0.2.0',
      },
      {
        workflow: 'ci.yml',
        line: 7,
        pinned: null,
        ref: '7982b969ed459d0ab6c3ef7b7974535ffc3cd008',
      },
      { workflow: 'ci.yml', line: 8, pinned: '0.3.0', ref: null },
      { workflow: 'ci.yml', line: 9, pinned: null, ref: null },
    ])
  })

  it('reads an install that spans several lines or uses the equals form', async () => {
    const root = await repoWith(
      steps(
        '|\n          cargo install --locked --git https://github.com/syntopica/codeality \\\n            --tag cargo-baseline-v0.4.0 cargo-baseline',
        'cargo install --git https://github.com/syntopica/codeality --tag=cargo-baseline-v0.3.0 cargo-baseline',
        'cargo install cargo-baseline --rev=7982b96',
      ),
    )
    expect(await findRustConsumers(root)).toMatchObject([
      { line: 7, pinned: '0.4.0', ref: 'cargo-baseline-v0.4.0' },
      { line: 9, pinned: '0.3.0', ref: 'cargo-baseline-v0.3.0' },
      { line: 10, pinned: null, ref: '7982b96' },
    ])
  })
})
