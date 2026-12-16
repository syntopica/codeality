import { parse } from 'jsonc-parser'

import { readProjectFile } from '../../../config/readProjectFile.mjs'
import { readReference } from '../../../config/readReference.mjs'

/**
 * A project duplicate-code setting looser than the shared one: a higher
 * `threshold` (more duplication allowed) or a higher `minTokens` (shorter
 * clones ignored), in `.jscpd.json`, the `jscpd` key of package.json or the
 * flags of a script. JSON holds no comment, so only a waiver explains one.
 */
export async function jscpdFindings({ root, manifest }) {
  const shared = JSON.parse(await readReference('jscpd'))
  const sources = [
    ['.jscpd.json', parse((await readProjectFile(root, '.jscpd.json')) ?? '')],
    ['package.json', manifest.jscpd],
  ]
  for (const script of Object.values(manifest.scripts ?? {})) {
    if (!/\b(?:jscpd|baseline-dupes)\b/.test(script)) continue
    const flag = (name) =>
      // eslint-disable-next-line security/detect-non-literal-regexp -- one of the two fixed names below
      new RegExp(String.raw`--${name}[=\s]+(\d+(?:\.\d+)?)`).exec(script)?.[1]
    sources.push([
      'package.json',
      { threshold: flag('threshold'), minTokens: flag('min-tokens') },
    ])
  }
  return sources.flatMap(([path, config]) =>
    ['threshold', 'minTokens']
      .filter((key) => Number(config?.[key]) > shared[key])
      .map((key) => ({
        id: 'npm:config',
        subject: `jscpd.${key}`,
        level: 'error',
        actual: `${key} is ${config[key]}`,
        expected: `at most ${shared[key]}`,
        evidence: [{ path, line: null }],
        detail: `Remove ${key} from ${path}, or waive it with a reason.`,
      })),
  )
}
