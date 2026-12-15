/**
 * `'off'` or `'warn'` when an ESLint rule entry's AST value turns the rule
 * down (`0`, `1`, `'off'`, `'warn'`, or an array starting with one of them),
 * otherwise null.
 */
export function turnedDownSeverity(value) {
  const node = value?.type === 'ArrayExpression' ? value.elements[0] : value
  if (node?.type !== 'Literal') return null
  const names = { 0: 'off', 1: 'warn', off: 'off', warn: 'warn' }
  return Object.hasOwn(names, node.value) ? names[node.value] : null
}
