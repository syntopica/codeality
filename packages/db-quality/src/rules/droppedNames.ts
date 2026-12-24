import { qualifiedName } from '@/sql/qualifiedName.js'
import { splitTopLevel } from '@/sql/splitTopLevel.js'

/** The qualified names a `drop table` or `drop index` removes, none for any other statement. */
export const droppedNames = (
  kind: 'table' | 'index',
  text: string,
): string[] => {
  const [, dropped, list = ''] =
    /^drop (table|index) (?:concurrently )?(?:if exists )?(.+?)(?: (?:cascade|restrict))?$/.exec(
      text,
    ) ?? []
  return dropped === kind ? splitTopLevel(list).map(qualifiedName) : []
}
