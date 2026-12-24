import { alteredFunction } from '@/rules/alteredFunction.js'
import type { FunctionState } from '@/rules/FunctionState.js'
import { isSameFunction } from '@/rules/isSameFunction.js'
import type { NormalizedStatement } from '@/rules/NormalizedStatement.js'
import { parseFunctionSignature } from '@/rules/parseFunctionSignature.js'
import { splitTopLevel } from '@/sql/splitTopLevel.js'

/** The functions in place after one statement creates, alters or drops some; the same list for any other statement. */
export const functionsAfter = (
  functions: FunctionState[],
  { ref, text }: NormalizedStatement,
): FunctionState[] => {
  const [, verb, rest = ''] =
    /^(create(?: or replace)?|alter|drop) (?:function|procedure|routine) (?:if exists )?(.+)$/.exec(
      text,
    ) ?? []
  if (verb === undefined) return functions
  const named = (verb === 'drop' ? splitTopLevel(rest) : [rest]).flatMap(
    (item) => parseFunctionSignature(item) ?? [],
  )
  const isNamed = (state: FunctionState): boolean =>
    named.some(({ signature }) => isSameFunction(state, signature))
  const others = functions.filter((state) => !isNamed(state))
  if (verb === 'drop') return others
  const fresh = named.map(({ signature, options }) =>
    alteredFunction(
      { ...signature, definer: false, pinned: false, ref },
      options,
      ref,
    ),
  )
  const known = functions.filter(isNamed)
  if (verb !== 'alter' || known.length === 0) return [...others, ...fresh]
  const options = named[0]?.options ?? ''
  return [
    ...others,
    ...known.map((state) => alteredFunction(state, options, ref)),
  ]
}
