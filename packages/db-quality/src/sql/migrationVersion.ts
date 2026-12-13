/** The leading digits of a migration file name, undefined when it has none. */
export const migrationVersion = (path: string): string | undefined =>
  /^\d+/.exec(path.slice(path.lastIndexOf('/') + 1))?.[0]
