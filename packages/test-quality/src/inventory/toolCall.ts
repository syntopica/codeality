import { isRunAsBinary } from '@/inventory/isRunAsBinary.js'
import { shellWords } from '@/inventory/shellWords.js'
import { PACKAGE_MANAGERS } from '@/model/PACKAGE_MANAGERS.js'
import { RUNNER_VALUE_FLAG } from '@/model/RUNNER_VALUE_FLAG.js'
import { TOOL_RUNNERS } from '@/model/TOOL_RUNNERS.js'
import type { ToolCall } from '@/model/ToolCall.js'

/**
 * The tool one shell command runs, behind any `VAR=value`, runner and runner
 * flags. The tool is the first other word, never one inside an argument: a
 * cache path such as `node_modules/.cache/eslint/` names a tool too.
 */
export const toolCall = (command: string): ToolCall | undefined => {
  const words = shellWords(command)
  const index = words.findIndex(
    (word, at) =>
      !RUNNER_VALUE_FLAG.test(words[at - 1] ?? '') &&
      !/^\w+=/.test(word) &&
      !word.startsWith('-') &&
      !TOOL_RUNNERS.includes(word) &&
      !isRunAsBinary(words, at),
  )
  if (index === -1) return undefined
  return {
    tool: (words[index] ?? '').replace(/^.*node_modules\/\.bin\//, ''),
    args: words.slice(index + 1),
    byName: PACKAGE_MANAGERS.includes(
      words
        .slice(0, index)
        .findLast(
          (word, at) => !word.startsWith('-') && !isRunAsBinary(words, at),
        ) ?? '',
    ),
  }
}
