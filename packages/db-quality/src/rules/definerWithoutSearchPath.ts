import { functionsAfter } from '@/rules/functionsAfter.js'
import type { FunctionState } from '@/rules/FunctionState.js'
import { isOpenDefiner } from '@/rules/isOpenDefiner.js'
import { makeSqlFinding } from '@/rules/makeSqlFinding.js'
import { normalizedStatements } from '@/rules/normalizedStatements.js'
import type { SqlRule } from '@/rules/SqlRule.js'

export const definerWithoutSearchPath: SqlRule = {
  code: 'BDB005',
  name: 'definer-without-search-path',
  severity: 'error',
  run: (set) =>
    normalizedStatements(set)
      .reduce<FunctionState[]>(functionsAfter, [])
      .filter(isOpenDefiner)
      .map((state) =>
        makeSqlFinding(
          definerWithoutSearchPath,
          state.ref,
          state.name,
          'SECURITY DEFINER function without "set search_path": a caller can shadow the objects it touches',
        ),
      ),
}
