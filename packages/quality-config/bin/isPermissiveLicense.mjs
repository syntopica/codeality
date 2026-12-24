import { PERMISSIVE_LICENSES } from './permissiveLicenses.mjs'

/**
 * Whether an SPDX expression lets the package be redistributed freely. One
 * permissive option of an `OR` is enough, because the consumer picks; every
 * term of an `AND` binds, and it binds tighter than `OR`. An exception
 * (`WITH`) only adds permissions, so it never changes the answer. Text that is
 * not an SPDX expression is not permissive.
 */
export function isPermissiveLicense(license) {
  const tokens = (license ?? '').match(/[()]|[^\s()]+/g) ?? []
  let complete = true
  const take = (word) =>
    tokens[0]?.toUpperCase() === word && tokens.shift() !== undefined
  const term = () => {
    if (take('(')) {
      const inner = either()
      return take(')') && inner
    }
    const name = tokens.shift()
    if (name === undefined) complete = false
    const permissive = PERMISSIVE_LICENSES.has(name?.replace(/\+$/, ''))
    if (take('WITH')) tokens.shift()
    return permissive
  }
  // Every operand is read even when the answer is known, to consume its tokens.
  const every = () => {
    let result = term()
    while (take('AND')) result = term() && result
    return result
  }
  const either = () => {
    let result = every()
    while (take('OR')) result = every() || result
    return result
  }
  return either() && complete && tokens.length === 0
}
