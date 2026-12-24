import type { ToolCall } from '@/model/ToolCall.js'

/**
 * Whether a call is ESLint, or Prettier over files, without `--cache`. A list
 * the hook hands over (`{staged_files}`) is exempt: it is already only what
 * changed, unless the call names the whole directory beside it.
 * `--cache-location` alone does not turn the cache on.
 */
export const isUncached = ({ tool, args }: ToolCall): boolean => {
  if (tool !== 'eslint' && tool !== 'prettier') return false
  if (args.some((arg) => /^--cache(?:=|$)/.test(arg))) return false
  if (
    args.some((arg) => /\{(?:staged_files|push_files|files)\}/.test(arg)) &&
    !args.some((arg) => /^\.\/?$/.test(arg))
  )
    return false
  return (
    tool === 'eslint' ||
    args.some((arg) =>
      /^(?:-[cwl]|--(?:check|write|list-different))$/.test(arg),
    )
  )
}
