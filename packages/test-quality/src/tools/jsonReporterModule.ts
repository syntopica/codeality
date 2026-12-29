import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * The project's own Vitest JSON reporter under a name no config uses. Vitest
 * gives `--reporter=json` the options a config sets for `json`, whose
 * `outputFile` wins over `--outputFile`, so the report would land on the
 * project's own file. Vitest 3 exports the reporter from `reporters.js`.
 */
export const jsonReporterModule = (vitest: string): string => {
  const [entry = ''] = ['reporters.js', 'node.js']
    .map((name) => join(vitest, 'dist', name))
    .filter((path) => existsSync(path))
  const source = `export { JsonReporter as default } from ${JSON.stringify(pathToFileURL(entry).href)}`
  return `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
}
