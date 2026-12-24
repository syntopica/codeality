import { ConfigError } from '@syntopica/gate-kit/ConfigError'

/** The value of a counting flag, or the fallback when it was not given. */
export const positiveInteger = (
  value: string | boolean | undefined,
  flag: string,
  fallback: number,
): number => {
  if (value === undefined) return fallback
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value))
    throw new ConfigError(`${flag} needs a positive integer`)
  return Number(value)
}
