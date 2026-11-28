import type { Observation } from '@/model/Observation.js'

/**
 * A hook that reaches a vitest script collecting coverage. Instrumenting
 * every file costs wall time on each commit or push; the moment to ask
 * whether the threshold belongs in hosted CI instead of the local hook.
 */
export const hookRunsCoverage = (
  reached: string[],
  scripts: Record<string, string>,
  hook: string,
): Observation[] => {
  const evidence = reached
    .filter((name) =>
      /\bvitest\b(?!\s+--?watch)[^&|;]*--coverage(?!\.enabled[= ]false)\b/.test(
        scripts[name] ?? '',
      ),
    )
    .map((name) => `${name}: ${scripts[name] ?? ''}`)
  if (evidence.length === 0) return []
  return [
    {
      name: 'hook-runs-coverage',
      message: `the ${hook} hook collects coverage on every run`,
      evidence,
    },
  ]
}
