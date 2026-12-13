import { POLICY_DROP } from '@/rules/POLICY_DROP.js'
import type { PolicyChange } from '@/rules/PolicyChange.js'
import { qualifiedName } from '@/sql/qualifiedName.js'
import { unquotedIdentifier } from '@/sql/unquotedIdentifier.js'

export const parsePolicyDrop = (text: string): PolicyChange | undefined => {
  const [, name = '', table = ''] = POLICY_DROP.exec(text) ?? []
  return name === ''
    ? undefined
    : {
        kind: 'drop',
        name: unquotedIdentifier(name),
        table: qualifiedName(table),
      }
}
