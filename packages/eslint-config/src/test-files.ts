const SCRIPT = '{js,jsx,mjs,cjs,ts,tsx,mts,cts}'

/** Test files and the scaffolding that lives beside them. */
export const TEST_FILES = [
  `**/*.{test,spec}.${SCRIPT}`,
  `**/__tests__/**/*.${SCRIPT}`,
  `**/tests/**/*.${SCRIPT}`,
  `**/test/**/*.${SCRIPT}`,
]
