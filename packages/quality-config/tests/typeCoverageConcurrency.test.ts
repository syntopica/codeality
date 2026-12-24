import { spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

it('checks two projects at a time and reports them in order', () => {
  const root = mkdtempSync(join(tmpdir(), 'quality-type-coverage-'))
  try {
    const projects = ['a', 'b', 'c', 'd']
    writeFileSync(
      join(root, 'tsconfig.json'),
      JSON.stringify({
        files: [],
        references: projects.map((name) => ({
          path: `./tsconfig.${name}.json`,
        })),
      }),
    )
    for (const name of projects)
      writeFileSync(join(root, `tsconfig.${name}.json`), '{}')
    const installed = join(root, 'node_modules/type-coverage')
    mkdirSync(installed, { recursive: true })
    writeFileSync(
      join(installed, 'package.json'),
      JSON.stringify({ name: 'type-coverage', bin: 'cli.cjs' }),
    )
    const log = join(root, 'log.txt')
    // Project a finishes last of the first pair, and project c is below the threshold.
    writeFileSync(
      join(installed, 'cli.cjs'),
      `const { appendFileSync } = require('node:fs')
const name = process.argv[process.argv.indexOf('-p') + 1].match(/tsconfig\\.(\\w)\\.json/)[1]
appendFileSync(${JSON.stringify(log)}, '+')
setTimeout(() => {
  appendFileSync(${JSON.stringify(log)}, '-')
  console.log('report of ' + name)
  process.exit(name === 'c' ? 1 : 0)
}, name === 'a' ? 900 : 300)`,
    )

    const run = spawnSync(
      process.execPath,
      [join(import.meta.dirname, '../bin/baseline-type-coverage.mjs')],
      { cwd: root, encoding: 'utf8' },
    )

    const output = run.stdout + run.stderr
    expect(run.status, output).toBe(1)
    expect(
      [...run.stdout.matchAll(/tsconfig\.(\w)\.json/g)].map(([, name]) => name),
      output,
    ).toEqual(['a', 'b', 'd'])
    expect(run.stderr).toContain('report of c')
    let running = 0
    const seen = Array.from(
      readFileSync(log, 'utf8'),
      (mark) => (running += mark === '+' ? 1 : -1),
    )
    expect(Math.max(...seen)).toBe(2)
    expect(seen).toHaveLength(8)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
