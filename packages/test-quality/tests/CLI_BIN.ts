import { fileURLToPath } from 'node:url'

export const CLI_BIN = fileURLToPath(
  new URL('../bin/codeality-test.mjs', import.meta.url),
)
