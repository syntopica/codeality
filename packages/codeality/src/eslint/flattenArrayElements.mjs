/**
 * Array-literal items one level flatter, as `.flat()` and `.concat()` treat
 * them: an `ArrayExpression` contributes its elements, anything else itself.
 */
export function flattenArrayElements(elements) {
  return elements.flatMap((element) =>
    element.type === 'ArrayExpression'
      ? element.elements.filter(Boolean)
      : [element],
  )
}
