import type ts from 'typescript'

import type { TypeScriptModule } from '@/postgrest/TypeScriptModule.js'

/** True for the platform's own `from`: `Array.from('abc')`, `Buffer.from('salt')`, a typed array, a stream or an iterator. */
export const isBuiltInReceiver = (
  compiler: TypeScriptModule,
  expression: ts.Expression,
): boolean =>
  compiler.isIdentifier(expression) &&
  /^(?:Buffer|Iterator|Readable|\w*Array)$/.test(expression.text)
