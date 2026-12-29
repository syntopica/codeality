import type { BaselineFile } from './BaselineFile.js'
import { ConfigError } from './ConfigError.js'

/** The document of a baseline; a merge conflict left in it is a configuration error that names the file. */
export const parseBaseline = (
  raw: string,
  filename: string,
): Partial<BaselineFile> | null => {
  try {
    return JSON.parse(raw) as Partial<BaselineFile> | null
  } catch (error) {
    throw new ConfigError(
      `${filename} is not valid JSON: ${(error as Error).message}`,
    )
  }
}
