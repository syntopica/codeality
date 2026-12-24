/** Words that stand before the tool they run: `pnpm exec eslint`, `cross-env A=1 eslint`. */
export const TOOL_RUNNERS: readonly string[] = [
  'pnpm',
  'yarn',
  'bun',
  'npm',
  'exec',
  'dlx',
  'x',
  'npx',
  'pnpx',
  'bunx',
  'cross-env',
  'env',
  'time',
]
