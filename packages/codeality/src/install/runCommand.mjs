import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

/**
 * Runs one planned command without a shell and resolves to `{ code,
 * output }`. It never rejects: a non-zero exit, or a program that is not
 * installed, is a result the caller turns into a restore. The package manager
 * still loads the repository's own configuration (yarnPath, bunfig.toml):
 * install --write is for repositories the person trusts. A repository with a
 * pnpmfile never gets here: planRepository leaves it to a person.
 */
export async function runCommand(argv, { cwd, env }) {
  try {
    const { stdout, stderr } = await promisify(execFile)(
      argv[0],
      argv.slice(1),
      {
        cwd,
        maxBuffer: 64 * 1024 * 1024,
        // Yarn Berry's switch for dependency build scripts; the other
        // managers take --ignore-scripts in their argv.
        env: { ...process.env, YARN_ENABLE_SCRIPTS: 'false', ...env },
      },
    )
    return { code: 0, output: `${stdout}${stderr}` }
  } catch (error) {
    return {
      code: typeof error.code === 'number' ? error.code : 1,
      output: `${error.stdout ?? ''}${error.stderr ?? ''}${error.message}`,
    }
  }
}
