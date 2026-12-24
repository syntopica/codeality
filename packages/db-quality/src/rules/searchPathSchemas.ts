import { splitTopLevel } from '@/sql/splitTopLevel.js'

/** The schemas of a search_path value, `public` when it names none this can resolve. */
export const searchPathSchemas = (value: string): string[] => {
  const schemas = splitTopLevel(value)
    .map((item) => item.replaceAll(/["']/g, '').trim())
    .filter((item) => !['', '$user', 'default', 'pg_catalog'].includes(item))
  return schemas.length > 0 ? schemas : ['public']
}
