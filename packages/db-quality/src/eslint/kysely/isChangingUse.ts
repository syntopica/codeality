import type { Rule } from 'eslint'

import { isAddingCall } from '@/eslint/kysely/isAddingCall.js'
import { isObjectAssignTarget } from '@/eslint/kysely/isObjectAssignTarget.js'
import { isWriteTarget } from '@/eslint/kysely/isWriteTarget.js'
import { outermostWrapper } from '@/eslint/kysely/outermostWrapper.js'

/** True for `o` in `o.key = value`, `o.push(value)` and `Object.assign(o, value)`: uses that can put a new value in the collection. */
export const isChangingUse = (identifier: Rule.Node): boolean => {
  const collection = outermostWrapper(identifier)
  if (isObjectAssignTarget(collection)) return true
  const { parent } = collection
  if (parent?.type !== 'MemberExpression' || parent.object !== collection)
    return false
  return isAddingCall(parent) || isWriteTarget(outermostWrapper(parent))
}
