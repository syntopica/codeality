import { chmod, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runCommand } from '../../src/install/runCommand.mjs'

describe('runCommand', () => {
  it('reports the exit code and the output, and never rejects', async () => {
    const cwd = process.cwd()
    expect(
      await runCommand([process.execPath, '-e', 'console.log(1)'], { cwd }),
    ).toEqual({ code: 0, output: '1\n' })
    expect(
      await runCommand(
        [
          process.execPath,
          '-e',
          'process.stdout.write(process.env.YARN_ENABLE_SCRIPTS)',
        ],
        { cwd },
      ),
    ).toEqual({ code: 0, output: 'false' })
    const failed = await runCommand(
      [process.execPath, '-e', 'console.error("no"); process.exit(4)'],
      { cwd },
    )
    expect(failed.code).toBe(4)
    expect(failed.output).toContain('no')
    expect(
      (await runCommand(['codeality-no-such-program'], { cwd })).code,
    ).toBe(1)
  })
  it('tells pnpm to load no pnpmfile', async () => {
    const bin = await mkdtemp(join(tmpdir(), 'cq-pnpm-'))
    await writeFile(
      join(bin, 'pnpm'),
      '#!/bin/sh\necho "$pnpm_config_ignore_pnpmfile $@"\n',
    )
    await chmod(join(bin, 'pnpm'), 0o755)
    const { output } = await runCommand(['pnpm', 'exec', 'lefthook'], {
      cwd: bin,
      env: { PATH: `${bin}${delimiter}${process.env.PATH}` },
    })
    expect(output).toBe('true --config.ignore-pnpmfile=true exec lefthook\n')
  })
})
