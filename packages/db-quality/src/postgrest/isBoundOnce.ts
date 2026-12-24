import type ts from 'typescript'

import { bindsAnotherValue } from '@/postgrest/bindsAnotherValue.js'
import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** True when the name `variable` gets a value of its own at most once in `scope`, so it cannot stand for another table. */
export const isBoundOnce = (
  compiler: TypeScriptModule,
  scope: ts.Node,
  variable: string,
): boolean => {
  let values = 0
  const visit = (node: ts.Node): void => {
    if (bindsAnotherValue(compiler, node, variable)) values += 1
    compiler.forEachChild(node, visit)
  }
  visit(scope)
  return values <= 1
}
