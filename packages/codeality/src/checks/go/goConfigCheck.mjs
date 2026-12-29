import { parse } from 'yaml'

import { lineOfEntry } from '../../config/lineOfEntry.mjs'
import { readProjectFile } from '../../config/readProjectFile.mjs'
import { readReference } from '../../config/readReference.mjs'
import { planNativeFinding } from '../../native/planNativeFinding.mjs'

/** The order golangci-lint looks the names up in: the first one wins. */
const FILES = [
  '.golangci.json',
  '.golangci.toml',
  '.golangci.yaml',
  '.golangci.yml',
]

/**
 * golangci-lint runs every linter of the shipped config. Exclusion rules are
 * scoped decisions (the shipped file leaves room for them) and are not judged.
 */
export const goConfigCheck = {
  id: 'go:config',
  ecosystem: 'go',
  scope: 'project',
  description:
    '.golangci.yml enables every linter of the config codeality-go ships.',
  plan: planNativeFinding,
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    const finding = (subject, fields) => ({
      id: 'go:config',
      subject,
      level: 'error',
      detail: '`codeality-go init --apply` restores the managed part.',
      ...fields,
    })
    let path
    let text = null
    for (const name of FILES) {
      text = await readProjectFile(ctx.project.abs, name)
      path = name
      if (text !== null) break
    }
    if (text === null) {
      return [
        finding('golangci', {
          actual: 'no .golangci.yml',
          expected: 'the config codeality-go ships',
          evidence: [],
        }),
      ]
    }
    if (path.endsWith('.toml')) {
      return [
        finding('golangci', {
          level: 'warn',
          status: 'unknown',
          actual: `${path} is not read`,
          expected: 'the linters in .golangci.yml',
          evidence: [{ path, line: null }],
        }),
      ]
    }
    const linters = parse(text)?.linters ?? {}
    const disabled = new Set(linters.disable ?? [])
    const enabled = new Set(linters.enable ?? [])
    const reference = parse(await readReference('golangci')).linters.enable
    return reference
      .filter(
        (name) =>
          disabled.has(name) ||
          !(linters.default === 'all' || enabled.has(name)),
      )
      .map((name) =>
        finding(name, {
          actual: `${name} is ${disabled.has(name) ? 'disabled' : 'not enabled'}`,
          expected: `${name} in linters.enable`,
          evidence: [
            { path, line: disabled.has(name) ? lineOfEntry(text, name) : null },
          ],
        }),
      )
  },
}
