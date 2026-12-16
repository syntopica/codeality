import { parse } from 'jsonc-parser'

import { readProjectFile } from '../../../config/readProjectFile.mjs'

const FILES = ['.oxlintrc.json', 'oxlint.json', '.oxlintrc']

/** The oxlint config exists and keeps the `correctness` category denied. */
export async function oxlintFindings({ root, names }) {
  const name = FILES.find((candidate) => names.includes(candidate))
  const base = {
    id: 'npm:config',
    subject: 'oxlint',
    level: 'error',
    expected: 'categories.correctness is deny',
  }
  if (!name) {
    return [
      {
        ...base,
        data: { create: '.oxlintrc.json' },
        actual: 'no oxlint config',
        evidence: [],
        detail: 'Create .oxlintrc.json; `codeality install --write` does it.',
      },
    ]
  }
  const config = parse((await readProjectFile(root, name)) ?? '')
  const level = config?.categories?.correctness
  if (level === 'deny' || level === 'error') return []
  return [
    {
      ...base,
      actual: `categories.correctness is ${level ?? 'not set'}`,
      evidence: [{ path: name, line: null }],
      detail: `Set categories.correctness to "deny" in ${name}.`,
    },
  ]
}
