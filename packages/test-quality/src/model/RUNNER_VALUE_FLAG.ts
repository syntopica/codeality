/** Package manager flags whose value is the next word: `pnpm --filter web exec eslint`. */
export const RUNNER_VALUE_FLAG = /^(?:-F|-C|--filter|--dir|--cwd|--prefix)$/
