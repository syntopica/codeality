import { isFunction, traverseFast } from '@babel/types'

import { loadedModule } from '@/inventory/loadedModule.js'
import { parseSource } from '@/inventory/parseSource.js'
import { DOM_SETUP_MODULE } from '@/model/DOM_SETUP_MODULE.js'

/**
 * The DOM-only modules a setup file loads as soon as it runs. What a function
 * body requires, such as a `vi.mock` factory, loads only when it is called.
 */
export const domSetupImports = (file: string, source: string): string[] => {
  const tree = parseSource(file, source)
  const modules: string[] = []
  if (tree === undefined) return modules
  traverseFast(tree, (node) => {
    if (isFunction(node)) return traverseFast.skip
    const module = loadedModule(node)
    if (module !== undefined && DOM_SETUP_MODULE.test(module))
      modules.push(module)
    return undefined
  })
  return modules
}
