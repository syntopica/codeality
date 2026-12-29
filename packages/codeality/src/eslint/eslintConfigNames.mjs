// The six flat-config file names ESLint loads.
export const ESLINT_CONFIG_NAMES = ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs'].map(
  (extension) => `eslint.config.${extension}`,
)
