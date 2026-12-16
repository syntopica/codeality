import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const SHELL_SCRIPT =
  /(?:\b(?:bash|sh)\s+|^\s*)((?:\.\/)?[\w/-][\w./-]*\.sh)\b/gm
const COMMENT_LINE = /^\s*#.*$/gm

/**
 * A hook command followed by the text of the shell scripts it hands the work
 * to (`bash scripts/hooks/pre-push-gate.sh`), read from the repository root
 * where lefthook runs it. Comment lines are dropped: a script that explains
 * `pnpm check:ci` does not run it.
 */
export async function readHookCommand(repoRoot, run) {
  const texts = [run]
  for (const [, path] of run.matchAll(SHELL_SCRIPT)) {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      const script = await readFile(resolve(repoRoot, path), 'utf8')
      texts.push(script.replace(COMMENT_LINE, ''))
    } catch {
      /* named but not present: nothing to follow */
    }
  }
  return texts.join('\n')
}
