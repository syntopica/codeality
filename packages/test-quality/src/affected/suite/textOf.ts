import type { FileReader } from '@/model/FileReader.js'

/** A file's text; undefined when it is missing, a directory or unreadable. */
export const textOf = (io: FileReader, path: string): string | undefined => {
  try {
    return io.readText(path)
  } catch {
    return undefined
  }
}
