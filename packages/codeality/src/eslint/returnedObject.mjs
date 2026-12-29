/**
 * The object literal a function expression returns, as `=> ({ ... })` or as
 * the only `return` its body ends with. Null when what it returns depends on
 * more than that.
 */
export function returnedObject(node) {
  if (
    node?.type !== 'ArrowFunctionExpression' &&
    node?.type !== 'FunctionExpression'
  ) {
    return null
  }
  const statements = node.body.type === 'BlockStatement' && node.body.body
  let value = node.body
  if (statements) {
    const last = statements.at(-1)
    const plain = statements
      .slice(0, -1)
      .every(({ type }) => type === 'VariableDeclaration')
    if (!plain || last?.type !== 'ReturnStatement') return null
    value = last.argument
  }
  while (value?.type === 'ParenthesizedExpression') value = value.expression
  return value?.type === 'ObjectExpression' ? value : null
}
