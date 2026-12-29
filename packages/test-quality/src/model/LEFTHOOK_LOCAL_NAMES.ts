import { LEFTHOOK_CONFIG_NAMES } from '@/model/LEFTHOOK_CONFIG_NAMES.js'

/** The files a developer overrides the shared lefthook config with, kept out of git. */
export const LEFTHOOK_LOCAL_NAMES = LEFTHOOK_CONFIG_NAMES.map((name) =>
  name.replace(/lefthook(?=\.\w+$)/, 'lefthook-local'),
)
