/** Every config file lefthook loads, in the order it looks for them. */
export const LEFTHOOK_CONFIG_NAMES = [
  'lefthook',
  '.lefthook',
  '.config/lefthook',
].flatMap((name) =>
  ['yml', 'yaml', 'json', 'jsonc', 'toml'].map((type) => `${name}.${type}`),
)
