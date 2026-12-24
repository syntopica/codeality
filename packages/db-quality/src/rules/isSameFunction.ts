import type { FunctionSignature } from '@/rules/FunctionSignature.js'

/** True when both name one function: the same name, and arguments of the same types unless one of them lists none. */
export const isSameFunction = (
  left: FunctionSignature,
  right: FunctionSignature,
): boolean =>
  left.name === right.name &&
  (left.args === undefined ||
    right.args === undefined ||
    left.args.join() === right.args.join())
