import { directoryAfter } from '@/inventory/directoryAfter.js'
import { quotedScripts } from '@/inventory/quotedScripts.js'
import { SHELL_TOKEN } from '@/inventory/SHELL_TOKEN.js'
import type { ShellStep } from '@/inventory/ShellStep.js'
import type { ShellWalk } from '@/inventory/ShellWalk.js'

/**
 * The commands of a script in order, each with its directory, and the
 * directory the script ends in. A separator inside quotes is text, and a `cd`
 * lasts until the end of the script or of its subshell.
 */
export const walkShell = (script: string, start = '.'): ShellWalk => {
  const steps: ShellStep[] = []
  const outer: string[] = []
  let directory = start
  let text = ''
  const endStep = (): void => {
    if (text.trim() !== '') {
      const quoted = quotedScripts(text.trim())
      steps.push({ text: quoted.text, directory })
      for (const inner of quoted.scripts) {
        steps.push(...walkShell(inner, directory).steps)
      }
      directory = directoryAfter(text, directory)
    }
    text = ''
  }
  for (const [token] of script.matchAll(SHELL_TOKEN)) {
    if (/^(?:&&|\|\||[;&|\n]|#.+)$/.test(token)) endStep()
    else if (token === '(' && text.trim() === '') outer.push(directory)
    else if (token === ')' && outer.length > 0) {
      endStep()
      directory = outer.pop() ?? start
    } else text += token
  }
  endStep()
  return { steps, directory }
}
