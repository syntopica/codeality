/** Where Vitest looks for a configuration in a directory. */
export const VITEST_CONFIG_NAMES = [
  'vitest.config',
  'vite.config',
  'vitest.workspace',
].flatMap((name) =>
  ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs'].map(
    (extension) => `${name}.${extension}`,
  ),
)
