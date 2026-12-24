import type { Rule } from 'eslint'

/** True for the `x.push` of `x.push(value)`, and for the other array methods that store an argument. */
export const isAddingCall = (member: Rule.Node): boolean => {
  const { parent } = member
  return (
    parent?.type === 'CallExpression' &&
    parent.callee === member &&
    member.type === 'MemberExpression' &&
    member.property.type === 'Identifier' &&
    /^(?:push|unshift|splice|fill)$/.test(member.property.name)
  )
}
