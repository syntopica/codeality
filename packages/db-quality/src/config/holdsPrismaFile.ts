import { readdirSync } from 'node:fs'

/** True when the directory holds, at any depth, a `.prisma` file. */
export const holdsPrismaFile = (directory: string): boolean =>
  readdirSync(directory, { recursive: true, withFileTypes: true }).some(
    (entry) => entry.isFile() && entry.name.endsWith('.prisma'),
  )
