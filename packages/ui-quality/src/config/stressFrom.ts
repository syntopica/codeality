import { expectConfig } from '@/config/expectConfig.js'

/** `stress`: whether to measure every screen again with extreme values. */
export const stressFrom = (value: unknown = false): boolean => {
  expectConfig(typeof value === 'boolean', 'stress must be true or false')
  return value
}
