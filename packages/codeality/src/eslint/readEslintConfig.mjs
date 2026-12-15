import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { parseSync } from 'oxc-parser'

import { commentAbove } from './commentAbove.mjs'
import { configElements } from './configElements.mjs'
import { lineAt } from './lineAt.mjs'
import { rootIdentifier } from './rootIdentifier.mjs'
import { turnedDownSeverity } from './turnedDownSeverity.mjs'

/**
 * A project's flat ESLint config, read as source and never executed: the
 * `@syntopica/eslint-config/<subpath>` factories it calls in its exported
 * array, the rules it turns `off` or `warn` (with the comment right above
 * the entry or its config object as the reason), and `dynamic` when an
 * element is neither a preset call, an object literal, nor reached from a
 * binding another package exports, so presets may hide behind it. Null when the project has no `eslint.config.*`.
 */
export async function readEslintConfig(root) {
  let path
  let text
  for (const name of ['ts', 'mts', 'js', 'mjs', 'cjs'].map(
    (extension) => `eslint.config.${extension}`,
  )) {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      text = await readFile(resolve(root, name), 'utf8')
      path = name
      break
    } catch {
      /* try the next name */
    }
  }
  if (text === undefined) return null

  const { program, comments } = parseSync(path, text)
  const factories = new Map()
  // Bindings imported from a package other than the baseline's: an element
  // reached from one (js.configs.recommended, globalIgnores(...)) cannot
  // carry a baseline preset, so it does not make the config dynamic.
  const packaged = new Set()
  for (const statement of program.body) {
    const source =
      statement.type === 'ImportDeclaration' && statement.source.value
    if (
      source &&
      !/^[./]/.test(source) &&
      !/^@(?:syntopica|busirocket)\/eslint-config\//.test(source)
    ) {
      for (const specifier of statement.specifiers)
        packaged.add(specifier.local.name)
    }
    // @busirocket was the packages' scope before the rename.
    const subpath = /^@(?:syntopica|busirocket)\/eslint-config\/([\w-]+)$/.exec(
      source || '',
    )?.[1]
    if (!subpath) continue
    for (const specifier of statement.specifiers) {
      factories.set(specifier.local.name, subpath)
    }
  }
  const exported = program.body.find(
    (statement) => statement.type === 'ExportDefaultDeclaration',
  )?.declaration
  const { elements, opaque } = configElements(exported, program)

  const presets = []
  const overrides = []
  let dynamic = opaque
  for (const element of elements) {
    const call = element.type === 'SpreadElement' ? element.argument : element
    const factory = call.type === 'CallExpression' && call.callee.name
    if (factory && factories.has(factory)) {
      presets.push({
        subpath: factories.get(factory),
        factory,
        line: lineAt(text, element.start),
      })
      continue
    }
    if (element.type !== 'ObjectExpression') {
      if (!packaged.has(rootIdentifier(element))) dynamic = true
      continue
    }
    const rules = element.properties.find(
      (property) =>
        (property.key?.name ?? property.key?.value) === 'rules' &&
        property.value?.type === 'ObjectExpression',
    )
    for (const entry of rules?.value.properties ?? []) {
      const rule =
        entry.key?.type === 'Literal' ? entry.key.value : entry.key?.name
      const severity = turnedDownSeverity(entry.value)
      if (typeof rule !== 'string' || !severity) continue
      overrides.push({
        rule,
        severity,
        line: lineAt(text, entry.start),
        reason:
          commentAbove(text, comments, entry.start) ??
          commentAbove(text, comments, element.start),
      })
    }
  }
  return { path, presets, overrides, dynamic }
}
