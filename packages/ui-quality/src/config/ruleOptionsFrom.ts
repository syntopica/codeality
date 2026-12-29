import { expectConfig } from '@/config/expectConfig.js'
import { isRecord } from '@/config/isRecord.js'
import { numericOptions } from '@/config/numericOptions.js'
import { RULE_DEFAULTS } from '@/config/RULE_DEFAULTS.js'
import type { RuleOptions } from '@/config/RuleOptions.js'
import { ruleSection } from '@/config/ruleSection.js'
import { rejectUnknownKeys } from '@syntopica/gate-kit/rejectUnknownKeys'

export const ruleOptionsFrom = (value: unknown): RuleOptions => {
  const rules = value ?? {}
  expectConfig(isRecord(rules), 'rules must be an object')
  rejectUnknownKeys(
    rules,
    Object.keys(RULE_DEFAULTS).map((name) =>
      name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
    ),
    'rules',
  )
  const read = <T extends Record<string, number>>(
    name: string,
    defaults: T,
  ): T => numericOptions(ruleSection(rules, name), defaults, `rules.${name}`)
  return {
    rowMisaligned: read('row-misaligned', RULE_DEFAULTS.rowMisaligned),
    controlInset: read('control-inset', RULE_DEFAULTS.controlInset),
    controlRowRagged: read(
      'control-row-ragged',
      RULE_DEFAULTS.controlRowRagged,
    ),
    edgeMisaligned: read('edge-misaligned', RULE_DEFAULTS.edgeMisaligned),
    contentWidth: read('content-width', RULE_DEFAULTS.contentWidth),
    palette: read('palette', RULE_DEFAULTS.palette),
    slowRequest: read('slow-request', RULE_DEFAULTS.slowRequest),
    tableWithoutControls: read(
      'table-without-controls',
      RULE_DEFAULTS.tableWithoutControls,
    ),
    zIndexSprawl: read('z-index-sprawl', RULE_DEFAULTS.zIndexSprawl),
  }
}
