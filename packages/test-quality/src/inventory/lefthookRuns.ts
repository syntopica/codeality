import { nestedRuns } from '@/inventory/nestedRuns.js'

/** Every `run` text under one hook of a lefthook config, behind a `cd` to its `root:`. */
export const lefthookRuns = (
  hook: string,
  config: Record<string, unknown>,
): string[] => nestedRuns(config[hook])
