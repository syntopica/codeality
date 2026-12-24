// A comment may show an index that is not there, and a string (`map:`,
// `@default("{}")`) may hold any bracket, so both are emptied first. Line
// breaks stay, because prisma-lint names a field by its line.
/** A Prisma schema with its comments removed and its strings emptied, every line still in its place. */
export const withoutCommentsAndStrings = (schema: string): string =>
  schema.replace(/"(?:[^"\\\n]|\\.)*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (token) =>
    token.startsWith('"') ? '""' : token.replaceAll(/[^\n]/g, ''),
  )
