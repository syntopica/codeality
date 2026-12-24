import type { PolicyChange } from '@/rules/PolicyChange.js'
import { parsePolicyDrop } from '@/rules/parsePolicyDrop.js'
import { parsePolicyWrite } from '@/rules/parsePolicyWrite.js'

/** The policy change a normalized statement makes, undefined for any other statement. */
export const parsePolicyChange = (text: string): PolicyChange | undefined =>
  parsePolicyDrop(text) ?? parsePolicyWrite(text)
