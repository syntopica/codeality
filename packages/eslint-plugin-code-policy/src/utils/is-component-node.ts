import type { TSESTree } from '@typescript-eslint/utils'

import { functionBindingName } from '@/utils/function-binding-name.js'
import { isDefaultExport } from '@/utils/is-default-export.js'
import { isTopLevelPosition } from '@/utils/is-top-level-position.js'
import { outermostComponentWrapper } from '@/utils/outermost-component-wrapper.js'
import { startsWithCamelPrefix } from '@/utils/starts-with-camel-prefix.js'

/**
 * Determines whether a function node is a top-level component declaration: a
 * module-scope function with a PascalCase name or exported as the default, or
 * one passed to a module-scope `memo` or `forwardRef`. A function named
 * `useXxx` is a custom hook, not a view, even in a `.tsx` file - calling React
 * hooks is what it exists for.
 */
export function isComponentNode(node: TSESTree.Node): boolean {
  const outer = outermostComponentWrapper(node)
  if (!isTopLevelPosition(outer)) return false
  const name = functionBindingName(outer)
  if (name && startsWithCamelPrefix(name, 'use')) return false
  if (outer !== node || (name && /^[A-Z]/.test(name))) return true
  return isDefaultExport(outer, name)
}
