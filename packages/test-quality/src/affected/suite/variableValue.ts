import { traverseFast, type File, type Node } from '@babel/types'

/** What a variable of the file is initialised with, or undefined. */
export const variableValue = (tree: File, name: string): Node | undefined => {
  let value: Node | undefined
  traverseFast(tree, (node) => {
    if (
      node.type === 'VariableDeclarator' &&
      node.id.type === 'Identifier' &&
      node.id.name === name
    )
      value = node.init ?? undefined
  })
  return value
}
