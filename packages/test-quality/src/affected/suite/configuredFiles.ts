import { dirname, join } from 'node:path'

import { traverseFast } from '@babel/types'

import { importedFile } from '@/affected/suite/importedFile.js'
import { moduleFileAt } from '@/affected/suite/moduleFileAt.js'
import { pathTexts } from '@/affected/suite/pathTexts.js'
import { textOf } from '@/affected/suite/textOf.js'
import { parseSource } from '@/inventory/parseSource.js'
import type { FileReader } from '@/model/FileReader.js'

/**
 * The existing files a Vitest configuration names under `setting`, read from
 * its source: loading it would run the project's code before any test is due.
 */
export const configuredFiles = (
  io: FileReader,
  configs: Iterable<string>,
  setting: 'extends' | 'globalSetup' | 'setupFiles',
  root: string,
): string[] =>
  [...configs].flatMap((config) => {
    const tree = parseSource(config, textOf(io, config) ?? '')
    const texts: string[] = []
    if (tree === undefined) return []
    traverseFast(tree, (node) => {
      if (node.type !== 'ObjectProperty') return
      const { key, value } = node
      const name = key.type === 'Identifier' ? key.name : undefined
      const quoted = key.type === 'StringLiteral' ? key.value : name
      if (quoted === setting) texts.push(...pathTexts(tree, value))
    })
    return texts.flatMap((text) => {
      const file =
        moduleFileAt(io, join(root, text)) ??
        moduleFileAt(io, join(dirname(config), text)) ??
        importedFile(io, config, text)
      return file === undefined ? [] : [file]
    })
  })
