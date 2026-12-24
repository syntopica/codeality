import type { SearchPath } from '@/rules/SearchPath.js'
import { searchPathSetBy } from '@/rules/searchPathSetBy.js'

/** The search_path after one normalized statement; the same object when the statement does not touch it. */
export const searchPathAfter = (path: SearchPath, text: string): SearchPath => {
  if (path.local && /^(?:commit|rollback|end)\b/.test(text))
    return { session: path.session }
  const setting = searchPathSetBy(text)
  if (setting === undefined) return path
  return setting.local
    ? { ...path, local: setting.schemas }
    : { session: setting.schemas }
}
