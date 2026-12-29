import { runGit } from './runGit.mjs'

/** The short name a symbolic ref points at, or null when it is none. */
export async function readSymbolicRef(root, ref) {
  try {
    const { stdout } = await runGit(['symbolic-ref', '--short', '-q', ref], {
      cwd: root,
    })
    return stdout.trim()
  } catch {
    return null
  }
}
