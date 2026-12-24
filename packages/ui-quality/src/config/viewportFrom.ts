import { expectConfig } from '@/config/expectConfig.js'
import { isRecord } from '@/config/isRecord.js'
import { numberField } from '@/config/numberField.js'
import type { Viewport } from '@/model/Viewport.js'
import { rejectUnknownKeys } from '@syntopica/gate-kit/rejectUnknownKeys'

export const viewportFrom = (value: unknown, index: number): Viewport => {
  const where = `viewports[${String(index)}]`
  expectConfig(isRecord(value), `${where} must be an object`)
  rejectUnknownKeys(value, ['width', 'height', 'mobile', 'textScale'], where)
  const mobile = value['mobile'] ?? false
  expectConfig(typeof mobile === 'boolean', `${where}.mobile must be a boolean`)
  const textScale = numberField(value, 'textScale', 1, where)
  return {
    width: numberField(value, 'width', 0, where),
    height: numberField(value, 'height', 0, where),
    ...(mobile ? { mobile } : {}),
    ...(textScale === 1 ? {} : { textScale }),
  }
}
