import { qualifiedName } from '@/sql/qualifiedName.js'

/** The qualified table a normalized `create table` makes; undefined for a temporary one and for any other statement. */
export const createdTableName = (text: string): string | undefined => {
  const name =
    /^create (?:unlogged )?table (?:if not exists )?((?:(?:"[^"]*")+|[^\s"(),.;]+)(?:\.(?:(?:"[^"]*")+|[^\s"(),.;]+))?)/.exec(
      text,
    )?.[1]
  return name === undefined ? undefined : qualifiedName(name)
}
