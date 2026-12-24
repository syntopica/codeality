import { functionArguments } from '@/rules/functionArguments.js'
import type { ParsedFunction } from '@/rules/ParsedFunction.js'
import { balancedGroupEnd } from '@/sql/balancedGroupEnd.js'
import { qualifiedName } from '@/sql/qualifiedName.js'
import { topLevelText } from '@/sql/topLevelText.js'

/** Reads `name(arguments) options`, or a bare `name options`. */
export const parseFunctionSignature = (
  text: string,
): ParsedFunction | undefined => {
  const [head = '', name = '', group] =
    /^((?:(?:"[^"]*")+|[^\s"(),.;]+)(?:\.(?:(?:"[^"]*")+|[^\s"(),.;]+))?) ?(\()?/.exec(
      text,
    ) ?? []
  if (name === '') return undefined
  const end =
    group === undefined ? head.length : balancedGroupEnd(text, head.length - 1)
  return {
    signature: {
      name: qualifiedName(name),
      args:
        group === undefined
          ? undefined
          : functionArguments(text.slice(head.length, end)),
    },
    options: topLevelText(text.slice(group === undefined ? end : end + 1)),
  }
}
