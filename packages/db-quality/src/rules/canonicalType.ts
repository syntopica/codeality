import { SQL_TYPE_ALIASES } from '@/rules/SQL_TYPE_ALIASES.js'

/** One spelling per PostgreSQL type, without quotes and without the schemas every search_path holds. */
export const canonicalType = (type: string): string => {
  const local = type.replace(/^"?(?:public|pg_catalog)"?\./, '')
  if (local === '"char"') return local
  if (local.startsWith('interval ')) return 'interval'
  const plain = local.replaceAll('"', '')
  return SQL_TYPE_ALIASES.get(plain) ?? plain
}
