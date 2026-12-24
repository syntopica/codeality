import { extname } from 'node:path'

import { parse as parseJsonc } from 'jsonc-parser'
import { parse as parseToml } from 'smol-toml'
import { parse as parseYaml } from 'yaml'

const PARSERS = {
  '.json': parseJsonc,
  '.jsonc': parseJsonc,
  '.toml': parseToml,
}

/** A config file as data, by its extension; YAML (which reads JSON) without one. */
export function parseHookConfig(path, text) {
  return (PARSERS[extname(path)] ?? parseYaml)(text) ?? {}
}
