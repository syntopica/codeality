import type { Rule, Scope } from 'eslint'
import type { Expression, Identifier, Super } from 'estree'

import { constInitializer } from '@/eslint/kysely/constInitializer.js'
import { isChangingUse } from '@/eslint/kysely/isChangingUse.js'
import { variableOf } from '@/eslint/kysely/variableOf.js'

/** The initializer of the `const` an identifier names, unless a later statement changes what it holds. */
export const constCollection = (
  identifier: Identifier,
  scope: Scope.Scope,
): Expression | Super | undefined =>
  variableOf(identifier, scope)?.references.some((reference) =>
    isChangingUse(reference.identifier as Rule.Node),
  )
    ? undefined
    : constInitializer(identifier, scope)
