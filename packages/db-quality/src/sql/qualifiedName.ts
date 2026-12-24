import { unquotedIdentifier } from '@/sql/unquotedIdentifier.js'

/** `schema.name` as PostgreSQL resolves it: quoted parts keep their case, unquoted ones are lower, `public` when no schema is given. */
export const qualifiedName = (raw: string): string => {
  const parts = raw
    .trim()
    .split('.')
    .map((part) =>
      part.startsWith('"') ? unquotedIdentifier(part) : part.toLowerCase(),
    )
  return parts.length === 1 ? `public.${parts[0] ?? ''}` : parts.join('.')
}
