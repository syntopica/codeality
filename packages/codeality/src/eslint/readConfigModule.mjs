import { dirname, join, relative } from 'node:path'

import { parseSync } from 'oxc-parser'

import { commentAbove } from './commentAbove.mjs'
import { configElements } from './configElements.mjs'
import { lineAt } from './lineAt.mjs'
import { localModuleCandidates } from './localModuleCandidates.mjs'
import { readContainedFile } from './readContainedFile.mjs'
import { rootIdentifier } from './rootIdentifier.mjs'
import { turnedDownSeverity } from './turnedDownSeverity.mjs'

/**
 * The presets, turned-down rules and dynamic flag of one flat-config
 * module (`path` relative to the project `root`), read as source. A spread
 * of a local module's default export (`...architecture` from
 * `./eslint.architecture.js`) is read the same way, a few levels deep, with
 * its overrides keeping their own file; a local module that cannot be read
 * makes the config dynamic.
 */
export async function readConfigModule(root, path, text, depth = 0) {
  const { program, comments } = parseSync(path, text)
  const factories = new Map()
  // Default imports from a relative path: modules this config may spread.
  const locals = new Map()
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
    if (source && /^\.\.?\//.test(source)) {
      for (const specifier of statement.specifiers) {
        if (specifier.type === 'ImportDefaultSpecifier') {
          locals.set(specifier.local.name, source)
        }
      }
    }
    if (!subpath) continue
    for (const specifier of statement.specifiers) {
      factories.set(specifier.local.name, subpath)
    }
  }
  const exported = program.body.find(
    (statement) => statement.type === 'ExportDefaultDeclaration',
  )?.declaration
  const { elements, opaque } = configElements(exported, program)

  const readLocal = async (source) => {
    for (const candidate of localModuleCandidates(
      join(dirname(path), source),
    )) {
      try {
        const localText = await readContainedFile(root, candidate)
        return await readConfigModule(
          root,
          relative('.', candidate),
          localText,
          depth + 1,
        )
      } catch {
        /* try the next extension */
      }
    }
    return null
  }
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
    const spread = element.type === 'SpreadElement' ? element.argument : null
    if (spread?.type === 'Identifier' && locals.has(spread.name) && depth < 3) {
      const local = await readLocal(locals.get(spread.name))
      if (local) {
        presets.push(...local.presets)
        overrides.push(...local.overrides)
        dynamic ||= local.dynamic
      } else dynamic = true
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
        path,
        rule,
        severity,
        line: lineAt(text, entry.start),
        reason:
          commentAbove(text, comments, entry.start) ??
          commentAbove(text, comments, rules.start) ??
          // The first thing inside the object, or the line above it.
          commentAbove(text, comments, element.properties[0].start) ??
          commentAbove(text, comments, element.start),
      })
    }
  }
  return { presets, overrides, dynamic }
}
