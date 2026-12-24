import { SCRIPT_WRAPPERS } from '@/init/SCRIPT_WRAPPERS.js'

// The gate needs credentials, so a project wraps it in the tool that loads
// them. The gate must be the last command, and nothing may hide its exit code.
/** True when the script is `codeality-db gate`, alone, behind a known wrapper or at the end of an `&&` chain. */
export const runsGate = (script: string): boolean => {
  const last = script.split('&&').at(-1)?.trim() ?? ''
  if (/[|;&\n#`]|\$\(/.test(script.replaceAll('&&', ''))) return false
  const command =
    /^(?:(.*)\s)?(?:\S*\/)?codeality-db(?:\.mjs)? +gate(?: +--json)?$/
  const match = command.exec(last)
  if (!match) return false
  const words = (match[1] ?? '').split(/\s+/).filter((word) => word !== '')
  if (words.some((word) => word === 'echo' || word === 'printf')) return false
  const wrapper = words.find((word) => !/^\w+=/.test(word))
  return wrapper === undefined || SCRIPT_WRAPPERS.has(wrapper)
}
