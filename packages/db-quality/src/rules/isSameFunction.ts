import type { FunctionSignature } from '@/rules/FunctionSignature.js'

/** True when both name one function: the same name, and arguments of the same types whether or not each gives the argument names. */
export const isSameFunction = (
  left: FunctionSignature,
  right: FunctionSignature,
): boolean => {
  if (left.name !== right.name) return false
  if (left.args === undefined || right.args === undefined) return true
  return (
    left.args.length === right.args.length &&
    left.args.every((own, index) => {
      const other = right.args?.[index] ?? ''
      return (
        own === other || own.endsWith(` ${other}`) || other.endsWith(` ${own}`)
      )
    })
  )
}
