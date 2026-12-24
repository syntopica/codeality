import { AXE_TIMEOUT_MS } from '@/config/AXE_TIMEOUT_MS.js'
import type { AxeConfig } from '@/config/AxeConfig.js'
import { expectConfig } from '@/config/expectConfig.js'
import { isRecord } from '@/config/isRecord.js'
import { numberField } from '@/config/numberField.js'
import { stringList } from '@/config/stringList.js'
import { rejectUnknownKeys } from '@syntopica/gate-kit/rejectUnknownKeys'

export const axeConfigFrom = (value: unknown): AxeConfig => {
  const record = value ?? {}
  expectConfig(isRecord(record), 'axe must be an object')
  rejectUnknownKeys(record, ['exclude', 'timeoutMs'], 'axe')
  return {
    exclude: stringList(record['exclude'], 'axe.exclude'),
    timeoutMs: numberField(record, 'timeoutMs', AXE_TIMEOUT_MS, 'axe'),
  }
}
