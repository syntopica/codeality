import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

import { createCruiseFixture } from './createCruiseFixture'
import { runBin } from './runBin'

const BIN = fileURLToPath(
  new URL('../bin/baseline-deps-graph.mjs', import.meta.url),
)
const CONFIG = { '.dependency-cruiser.cjs': 'module.exports = {}' }

let root = ''
afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

describe('baseline-deps-graph', () => {
  it.each([
    ['a project without tsconfig.json', { 'src/a.js': '' }, []],
    [
      'a mistyped directory',
      { 'tsconfig.json': '{}', 'src/a.ts': '' },
      ['scr'],
    ],
  ])('fails when it cruised nothing: %s', (_, files, args) => {
    root = createCruiseFixture({ ...CONFIG, ...files })
    const run = runBin('baseline-deps-graph', root, args)
    expect(run.status).toBe(1)
    expect(run.stderr).toContain('nothing was cruised')
    expect(run.stdout).not.toContain('no violations')
  })

  it.each([
    ['SIGINT', 130],
    ['SIGTERM', 143],
  ] as const)(
    'removes its temporary tsconfig and stops on %s',
    async (signal, code) => {
      const paths = '{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}'
      root = createCruiseFixture({
        ...CONFIG,
        'tsconfig.json': paths,
        'src/a.ts': '',
        'nested/tsconfig.json': paths,
        'nested/src/a.ts': '',
        // Signals the command while it waits for this process to end.
        'pnpm.cjs': `process.kill(process.ppid, '${signal}'); setTimeout(() => {}, 300)`,
      })
      const child = spawn(process.execPath, [BIN], {
        cwd: root,
        env: {
          ...process.env,
          PATH: '',
          npm_execpath: join(root, 'pnpm.cjs'),
        },
      })
      let output = ''
      child.stdout.on('data', (chunk: Buffer) => {
        output += chunk.toString()
      })
      const [status] = (await once(child, 'close')) as [number | null]
      expect(status).toBe(code)
      expect(output.match(/cruising/g)).toHaveLength(1)
      for (const dir of [root, join(root, 'nested')])
        expect(readdirSync(dir).join()).not.toContain('baseline-depcruise')
    },
  )
})
