import { expectConfig } from '@/config/expectConfig.js'
import { HEX_COLOR_PATTERN } from '@/config/HEX_COLOR_PATTERN.js'
import { isRecord } from '@/config/isRecord.js'
import { optionalString } from '@/config/optionalString.js'
import type { PaletteConfig } from '@/config/PaletteConfig.js'
import { stringList } from '@/config/stringList.js'
import { rejectUnknownKeys } from '@syntopica/gate-kit/rejectUnknownKeys'

export const paletteFrom = (value: unknown): PaletteConfig | null => {
  if (value === undefined || value === null) return null
  expectConfig(isRecord(value), 'palette must be an object')
  rejectUnknownKeys(value, ['variablePrefixes', 'colors', 'accent'], 'palette')
  const colors = stringList(value['colors'], 'palette.colors')
  expectConfig(
    colors.every((color) => HEX_COLOR_PATTERN.test(color)),
    'palette.colors must be #rgb or #rrggbb values',
  )
  const accent = optionalString(value, 'accent', 'palette')
  expectConfig(
    accent === null || HEX_COLOR_PATTERN.test(accent),
    'palette.accent must be a #rgb or #rrggbb value',
  )
  return {
    variablePrefixes: stringList(
      value['variablePrefixes'],
      'palette.variablePrefixes',
    ),
    colors,
    accent,
  }
}
