import { isScalar, LineCounter, parseDocument } from 'yaml'

import { readProjectFile } from '../config/readProjectFile.mjs'
import { parseOverrideSelector } from './parseOverrideSelector.mjs'

/**
 * The `overrides` of the project's `pnpm-workspace.yaml`, each with its parsed
 * selector, its value and its line. Empty without the file or the key.
 */
export async function readOverrides(root) {
  const text = await readProjectFile(root, 'pnpm-workspace.yaml')
  if (!text) return []
  const lineCounter = new LineCounter()
  const overrides = parseDocument(text, { lineCounter }).get('overrides')
  return (overrides?.items ?? [])
    .filter(({ key, value }) => isScalar(key) && isScalar(value))
    .map(({ key, value }) => ({
      ...parseOverrideSelector(String(key.value)),
      selector: String(key.value),
      value: String(value.value),
      line: lineCounter.linePos(key.range[0]).line,
    }))
}
