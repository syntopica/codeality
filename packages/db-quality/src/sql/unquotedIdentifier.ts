export const unquotedIdentifier = (identifier: string): string =>
  identifier.replaceAll('"', '')
