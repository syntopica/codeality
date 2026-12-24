import { traverseFast, type File } from '@babel/types'

import { specifierOf } from '@/affected/suite/specifierOf.js'

/** Every module a file can load, a re-export and a dynamic `import()` included; type-only imports are not. */
export const importSpecifiers = (tree: File): string[] => {
  const specifiers = new Set<string>()
  traverseFast(tree, (node) => {
    const specifier = specifierOf(node)
    if (specifier !== undefined) specifiers.add(specifier)
  })
  return [...specifiers]
}
