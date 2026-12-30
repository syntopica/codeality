import { directoryAfter } from '@/inventory/directoryAfter.js'
import { isPlainObject } from '@/inventory/isPlainObject.js'
import type { LefthookScript } from '@/model/LefthookScript.js'

/**
 * The script files one hook of a lefthook config runs: the keys of its
 * `scripts` table and every job with a `script:`.
 */
export const lefthookScripts = (
  hook: unknown,
  inherited = '.',
): LefthookScript[] => {
  if (typeof hook !== 'object' || hook === null) return []
  const table = hook as Record<string, unknown>
  const { root, script, runner, scripts } = table
  const directory =
    typeof root === 'string' ? directoryAfter(`cd '${root}'`, '.') : inherited
  const named = Object.entries(isPlainObject(scripts) ? scripts : {}).map(
    ([name, entry]) => ({ ...(isPlainObject(entry) ? entry : {}), name }),
  )
  return [
    ...(typeof script === 'string'
      ? [{ name: script, runner, directory }]
      : []),
    ...named.map((entry: Record<string, unknown>) => ({
      name: String(entry['name']),
      runner: entry['runner'],
      directory,
    })),
    ...Object.entries(table)
      .filter(([key]) => key !== 'scripts')
      .flatMap(([, child]) => lefthookScripts(child, directory)),
  ].map((found) => ({
    ...found,
    runner: typeof found.runner === 'string' ? found.runner : undefined,
  }))
}
