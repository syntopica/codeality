import { numberField } from '@/config/numberField.js'
import { rejectUnknownKeys } from '@syntopica/gate-kit/rejectUnknownKeys'

/** Every key of `defaults`, read from the section as a positive number. */
export const numericOptions = <T extends Record<string, number>>(
  section: Record<string, unknown>,
  defaults: T,
  where: string,
): T => {
  rejectUnknownKeys(section, Object.keys(defaults), where)
  return Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => [
      key,
      numberField(section, key, fallback, where),
    ]),
  ) as T
}
