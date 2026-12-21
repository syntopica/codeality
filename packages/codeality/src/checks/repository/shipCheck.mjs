import { runGit } from '../../git/runGit.mjs'
import { planShip } from '../../install/planShip.mjs'
import { readManifest } from '../../scaffold/readManifest.mjs'

/**
 * A repository with an `origin` publishes through `codeality ship`: sessions
 * that push at the same time queue instead of cancelling each other's deploy.
 */
export const shipCheck = {
  id: 'ship',
  ecosystem: 'repo',
  scope: 'repository',
  description:
    'A package.json script of a repository with an origin runs `codeality ship`, which queues concurrent pushes to the default branch.',
  applies: (ctx) => ctx.adopted !== false,
  plan: planShip,
  async inspect(ctx) {
    const root = ctx.repo.root
    let scripts
    try {
      scripts = Object.values((await readManifest(root)).scripts ?? {})
      await runGit(['config', '--get', 'remote.origin.url'], { cwd: root })
    } catch {
      return []
    }
    if (
      scripts.some((run) => /\bcodeality(?:\.mjs|@\S+)?\s+ship\b/.test(run))
    ) {
      return []
    }
    return [
      {
        id: 'ship',
        subject: 'script',
        level: 'warn',
        actual: 'no script runs `codeality ship`',
        expected: 'a `ship` script that runs `codeality ship`',
        evidence: [{ path: 'package.json', line: null }],
        detail:
          'Add it, with `--live "<command that prints the deployed commit>"` where a push deploys. Waive `ship` where nobody pushes to the default branch.',
      },
    ]
  },
}
