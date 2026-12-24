import type { EslintFileResult } from '@/adapters/eslint/EslintFileResult.js'

/** Throws on the first file ESLint could not parse: a file no rule read is not a clean one. */
export const assertEslintParsed = (files: EslintFileResult[]): void => {
  for (const { filePath, messages } of files) {
    const fatal = messages.find((message) => message.fatal === true)
    if (fatal)
      throw new Error(
        `eslint could not parse ${filePath}:${String(fatal.line ?? 0)}: ${fatal.message}`,
      )
  }
}
