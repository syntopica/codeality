import { extname } from 'node:path'

import { parse as parseToml } from 'smol-toml'
import { parse as parseYaml } from 'yaml'

import { parseJsoncStrictly } from '@/inventory/parseJsoncStrictly.js'

/** The format of a lefthook config file and its parser, by extension. */
export const lefthookParserFor = (
  path: string,
): [string, (text: string) => unknown] => {
  const type = extname(path)
  if (type === '.toml') return ['TOML', parseToml]
  if (type === '.json' || type === '.jsonc') return ['JSON', parseJsoncStrictly]
  return ['YAML', (text): unknown => parseYaml(text, { merge: true })]
}
