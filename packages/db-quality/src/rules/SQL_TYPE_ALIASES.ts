/** Spellings of one PostgreSQL type, so a signature matches however each migration writes it. */
export const SQL_TYPE_ALIASES: readonly (readonly [RegExp, string])[] = [
  [/\b(?:int|integer)\b/, 'int4'],
  [/\bbigint\b/, 'int8'],
  [/\bsmallint\b/, 'int2'],
  [/\bboolean\b/, 'bool'],
  [/\bdecimal\b/, 'numeric'],
  [/\breal\b/, 'float4'],
  [/\bdouble precision\b/, 'float8'],
  [/\bcharacter varying\b/, 'varchar'],
  [/\btimestamp with time zone\b/, 'timestamptz'],
  [/\btimestamp without time zone\b/, 'timestamp'],
]
