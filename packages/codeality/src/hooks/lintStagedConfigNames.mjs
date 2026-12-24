/** The files lint-staged looks for in a directory, after package.json. */
export const LINT_STAGED_CONFIG_NAMES = [
  '.lintstagedrc',
  ...['json', 'yaml', 'yml', 'mjs', 'mts', 'js', 'ts', 'cjs', 'cts'].map(
    (type) => `.lintstagedrc.${type}`,
  ),
  ...['mjs', 'mts', 'js', 'ts', 'cjs', 'cts'].map(
    (type) => `lint-staged.config.${type}`,
  ),
]
