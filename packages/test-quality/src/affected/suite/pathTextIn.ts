import type { Node } from '@babel/types'

/** The path a string, a template (`${root}/test/setup.ts`, without the directory) or a call (`resolve(root, 'test', 'setup.ts')`) spells. */
export const pathTextIn = (node: Node): string | undefined => {
  if (node.type === 'StringLiteral') return node.value
  if (node.type === 'TemplateLiteral')
    return node.quasis.map((part) => part.value.cooked).join('')
  if (node.type === 'CallExpression')
    return node.arguments
      .flatMap((part) => (part.type === 'StringLiteral' ? [part.value] : []))
      .join('/')
  return undefined
}
