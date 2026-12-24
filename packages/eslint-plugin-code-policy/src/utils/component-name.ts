import type { TSESTree } from '@typescript-eslint/utils'

import { functionBindingName } from '@/utils/function-binding-name.js'
import { outermostComponentWrapper } from '@/utils/outermost-component-wrapper.js'
import { pascalCase } from '@/utils/pascal-case.js'
import { pathBasename } from '@/utils/path-basename.js'
import { stripCodeExtension } from '@/utils/strip-code-extension.js'

/**
 * A component's name in PascalCase, ready to follow `use` in a hook name. An
 * anonymous component takes the name of its file.
 */
export function componentName(
  component:
    | TSESTree.FunctionDeclaration
    | TSESTree.FunctionExpression
    | TSESTree.ArrowFunctionExpression,
  filename: string,
): string {
  return pascalCase(
    functionBindingName(outermostComponentWrapper(component)) ??
      component.id?.name ??
      stripCodeExtension(pathBasename(filename)),
  )
}
