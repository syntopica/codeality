import { flattenArrayElements } from './flattenArrayElements.mjs'
import { returnedObject } from './returnedObject.mjs'

/**
 * The config-array elements of an `export default` expression, unwrapping
 * `await`, `satisfies`/`as`, a wrapping call such as `withNuxt(...)` or
 * `defineConfig([...])` with its method chain (`.append(...)`,
 * `.toConfigs()`), an array literal chained through `.concat(...)` or
 * `.flat()`, a `.map()` whose callback returns an object literal (that object
 * is the element), and an identifier bound to an array in the same module.
 * `opaque` is true when the export cannot be read this way.
 */
export function configElements(expression, program, depth = 0) {
  const node = expression
  if (!node || depth > 8) return { elements: [], opaque: true }
  if (
    node.type === 'AwaitExpression' ||
    node.type === 'TSAsExpression' ||
    node.type === 'TSSatisfiesExpression' ||
    node.type === 'ParenthesizedExpression'
  ) {
    return configElements(node.argument ?? node.expression, program, depth + 1)
  }
  if (node.type === 'ArrayExpression') {
    return { elements: node.elements.filter(Boolean), opaque: false }
  }
  if (node.type === 'Identifier') {
    const init = program.body
      .filter((statement) => statement.type === 'VariableDeclaration')
      .flatMap((statement) => statement.declarations)
      .find((declarator) => declarator.id?.name === node.name)?.init
    return configElements(init, program, depth + 1)
  }
  if (node.type !== 'CallExpression') return { elements: [], opaque: true }
  const [first] = node.arguments
  const own =
    node.arguments.length === 1 && first.type === 'ArrayExpression'
      ? first.elements.filter(Boolean)
      : node.arguments
  if (node.callee.type === 'MemberExpression') {
    const receiver = node.callee.object.type
    const method = node.callee.property?.name
    const mapped = method === 'map' ? returnedObject(node.arguments[0]) : null
    if (mapped) return { elements: [mapped], opaque: false }
    const arrayMethod = method === 'concat' || method === 'flat'
    if (receiver === 'ArrayExpression' && !arrayMethod) {
      return { elements: [], opaque: true }
    }
    if (receiver === 'CallExpression' || receiver === 'ArrayExpression') {
      const chained = configElements(node.callee.object, program, depth + 1)
      const elements =
        method === 'flat'
          ? flattenArrayElements(chained.elements)
          : method === 'concat'
            ? [...chained.elements, ...flattenArrayElements(node.arguments)]
            : [...chained.elements, ...own]
      return { elements, opaque: chained.opaque }
    }
  }
  return { elements: own, opaque: false }
}
