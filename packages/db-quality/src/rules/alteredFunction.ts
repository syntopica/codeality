import type { FunctionState } from '@/rules/FunctionState.js'
import { isOpenDefiner } from '@/rules/isOpenDefiner.js'
import { movedName } from '@/rules/movedName.js'
import type { StatementRef } from '@/rules/StatementRef.js'

/** `state` after an `alter function` with these options; `ref` becomes its statement only when that is what opened it. */
export const alteredFunction = (
  state: FunctionState,
  options: string,
  ref: StatementRef,
): FunctionState => {
  const next = {
    ...state,
    name: movedName(state.name, options.trim()) ?? state.name,
    definer:
      /\bsecurity definer\b/.test(options) ||
      (state.definer && !/\bsecurity invoker\b/.test(options)),
    pinned:
      /\bset "?search_path\b/.test(options) ||
      (state.pinned && !/\breset (?:"?search_path|all)\b/.test(options)),
  }
  return isOpenDefiner(next) && !isOpenDefiner(state) ? { ...next, ref } : next
}
