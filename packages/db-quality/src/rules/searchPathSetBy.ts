import { searchPathSchemas } from '@/rules/searchPathSchemas.js'
import type { SearchPathSetting } from '@/rules/SearchPathSetting.js'

/** The search_path a normalized `set`, `set_config` or `reset` gives, undefined for any other statement. */
export const searchPathSetBy = (
  text: string,
): SearchPathSetting | undefined => {
  if (/^(?:reset (?:all|"?search_path"?)|discard all)$/.test(text))
    return { schemas: ['public'], local: false }
  const [, scope, value] =
    /^set (session |local )?(?:"?search_path"? ?(?:=|to) ?|schema )(.+)$/.exec(
      text,
    ) ?? []
  if (value !== undefined)
    return { schemas: searchPathSchemas(value), local: scope === 'local ' }
  const [, argument, isLocal] =
    /^(?:select|perform) (?:"?pg_catalog"?\.)?"?set_config"? ?\( ?'search_path' ?, ?(.*?) ?, ?(true|false) ?\)/.exec(
      text,
    ) ?? []
  if (argument === undefined) return undefined
  // A value computed at run time is unknown: read it as the default.
  const list = /^'([^']*)'$/.exec(argument)?.[1] ?? ''
  return { schemas: searchPathSchemas(list), local: isLocal === 'true' }
}
