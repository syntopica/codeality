const DATA_FILES = ['**/*.{json,jsonc,json5,md,yml,yaml,css}']

/**
 * Keeps plugin presets that carry no `files` key off data files. Their rules
 * expect a JavaScript syntax tree: on the Markdown or YAML that `data-files`
 * adds they throw while loading, which stops the whole lint run.
 *
 * `ignores` rather than `files`, because a `files` glob would also make ESLint
 * lint file types the project never asked for.
 */
export const skipDataFiles = (configs: readonly unknown[]) =>
  configs.map((config) => {
    const { ignores = [], ...rest } = config as { ignores?: string[] }
    return { ...rest, ignores: [...ignores, ...DATA_FILES] }
  })
