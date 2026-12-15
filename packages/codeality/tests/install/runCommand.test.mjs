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
})
