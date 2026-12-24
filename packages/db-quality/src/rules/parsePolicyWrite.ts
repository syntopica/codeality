import { POLICY_CREATE_OR_ALTER } from '@/rules/POLICY_CREATE_OR_ALTER.js'
import { POLICY_RENAME } from '@/rules/POLICY_RENAME.js'
import type { PolicyChange } from '@/rules/PolicyChange.js'
import { policyClauses } from '@/rules/policyClauses.js'
import { qualifiedName } from '@/sql/qualifiedName.js'
import { unquotedIdentifier } from '@/sql/unquotedIdentifier.js'

/** A create, alter or rename of a policy, read from normalized statement text. */
export const parsePolicyWrite = (text: string): PolicyChange | undefined => {
  const match = POLICY_CREATE_OR_ALTER.exec(text)
  const [head = '', verb = '', name = '', table = ''] = match ?? []
  if (verb === '') return undefined
  const base = { name: unquotedIdentifier(name), table: qualifiedName(table) }
  const tail = text.slice(head.length).trim()
  const renamed = POLICY_RENAME.exec(tail)?.[1]
  if (renamed !== undefined) {
    return { ...base, kind: 'rename', newName: unquotedIdentifier(renamed) }
  }
  return {
    ...base,
    kind: verb === 'create' ? 'create' : 'alter',
    restrictive: /^as restrictive\b/.test(tail),
    ...policyClauses(tail),
  }
}
