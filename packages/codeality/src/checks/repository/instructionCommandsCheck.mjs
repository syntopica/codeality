import { resolve } from 'node:path'

import { readProjectFile } from '../../config/readProjectFile.mjs'
import { detectProjects } from '../../discovery/detectProjects.mjs'
import { readManifest } from '../../scaffold/readManifest.mjs'
import { workspaceRoots } from '../../scaffold/workspaceRoots.mjs'
import { isBunFile } from './isBunFile.mjs'

// `pnpm run x`, or `pnpm a:b`: a name with a colon is always a script, while
// `pnpm vitest` may be a binary and `pnpm install` is the manager's own.
const COMMAND =
  /\b(?:pnpm|npm|yarn|bun)\s+(?:run\s+([\w:.-]*\w)|([a-z][\w-]*(?::[\w-]+)+))(?![\w:*<{/-])/g

/**
 * The package scripts that the root agent instructions tell people to run
 * still exist somewhere in the repository. A script the file also runs in
 * another directory or through a filter belongs to a project this does not
 * resolve, and is skipped.
 */
export const instructionCommandsCheck = {
  id: 'instructions:commands',
  ecosystem: 'repo',
  scope: 'repository',
  description:
    'Every package script that CLAUDE.md or AGENTS.md names at the repository root exists in a package.json of the repository.',
  applies: (ctx) => ctx.adopted !== false,
  async inspect(ctx) {
    const root = ctx.repo.root
    const named = []
    const bunTargets = new Set()
    for (const path of ['CLAUDE.md', 'AGENTS.md']) {
      const lines = ((await readProjectFile(root, path)) ?? '').split('\n')
      const elsewhere = new Set()
      const found = []
      lines.forEach((text, index) => {
        const other = /\bcd\s|--filter|\s-[CF]\s|--prefix|--cwd/.test(text)
        for (const match of text.matchAll(COMMAND)) {
          const script = match[1] ?? match[2]
          if (match[0].startsWith('bun') && match[1]) {
            bunTargets.add(script)
          }
          if (other) elsewhere.add(script)
          else found.push({ path, line: index + 1, script })
        }
      })
      named.push(...found.filter(({ script }) => !elsewhere.has(script)))
    }
    if (!named.length) return []

    const scripts = new Set()
    for (const project of await detectProjects(root)) {
      if (project.ecosystem !== 'npm') continue
      const directory = resolve(root, project.path)
      for (const member of [directory, ...(await workspaceRoots(directory))]) {
        const manifest = await readManifest(member).catch(() => ({}))
        for (const name of Object.keys(manifest.scripts ?? {})) {
          scripts.add(name)
        }
      }
    }
    for (const target of bunTargets) {
      if (await isBunFile(root, target)) scripts.add(target)
    }
    const seen = new Set()
    return named
      .filter(({ path, script }) => {
        const key = `${path}\n${script}`
        if (scripts.has(script) || seen.has(key)) return false
        seen.add(key)
        return true
      })
      .map(({ path, line, script }) => ({
        id: 'instructions:commands',
        subject: script,
        level: 'warn',
        actual: `${path} names the script ${script}, which no package.json has`,
        expected: 'a script that exists',
        evidence: [{ path, line }],
        detail: `Update the command in ${path}.`,
      }))
  },
}
