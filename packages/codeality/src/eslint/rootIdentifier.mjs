/**
 * The identifier an expression is reached from: `js` for
 * `js.configs.recommended`, `tseslint` for `tseslint.config(...)`, `extra`
 * for `extra`. Null when it starts from anything else.
 */
export function rootIdentifier(node) {
  let current = node
  while (current) {
    if (current.type === 'Identifier') return current.name
    if (current.type === 'MemberExpression') current = current.object
    else if (current.type === 'CallExpression') current = current.callee
    else if (current.type === 'SpreadElement') current = current.argument
    else return null
  }
  return null
}
