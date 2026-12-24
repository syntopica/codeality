import { forwardedArguments } from '@/inventory/forwardedArguments.js'
import { runsElsewhere } from '@/inventory/runsElsewhere.js'
import type { ScriptCall } from '@/inventory/ScriptCall.js'
import type { ShellStep } from '@/inventory/ShellStep.js'
import { SCRIPT_REFERENCE } from '@/model/SCRIPT_REFERENCE.js'

/**
 * The root's package scripts one command starts, with the `pre` and `post`
 * scripts around each. Only the script itself gets the arguments.
 */
export const scriptCallsIn = (
  { text, directory }: ShellStep,
  scripts: Record<string, string>,
): ScriptCall[] =>
  [...text.matchAll(SCRIPT_REFERENCE)].flatMap((match) => {
    const [reference, name = ''] = match
    const rest = text.slice(match.index + reference.length)
    const manager = /^\w+/.exec(reference)?.[0] ?? ''
    // npm reads its own flags after the script name too, up to `--`.
    const managerCall =
      manager === 'npm' ? reference + rest.replace(/\s--\s.*$/s, '') : reference
    const body = scripts[name]
    if (body === undefined || runsElsewhere(managerCall, directory)) return []
    return [
      ...[`pre${name}`, `post${name}`].flatMap((around) => {
        const command = scripts[around]
        return command === undefined ? [] : [{ name: around, command }]
      }),
      {
        name,
        command: [body, ...forwardedArguments(manager, rest)].join(' '),
      },
    ]
  })
