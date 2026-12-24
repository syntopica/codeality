// eslint-plugin-drizzle 0.2.3 decides that a call has a where by comparing the
// last member name it visited anywhere, kept in a module variable. A read of
// `options.where` before an unguarded delete therefore hides it, and an
// update whose where comes after `.from(...)` is reported. This wraps a rule
// of the plugin and keeps its object matching, its message and its position,
// and takes over that one decision: the where must be on the reported chain.

/** Any member name but `where`: visiting it makes the plugin forget the last one. */
const FORGET = { type: 'MemberExpression', property: { type: 'Identifier' } }

/** Nodes around a link of a chain that do not end it: `db?.delete(t)!.where(x)`. */
const WRAPPERS = new Set(['ChainExpression', 'TSNonNullExpression'])

/** True when `.where` follows later on the call chain that `member` belongs to. */
const chainHasWhere = (member) => {
  let node = member
  for (;;) {
    const { parent } = node
    if (parent?.type === 'MemberExpression' && parent.object === node) {
      if (!parent.computed && parent.property.name === 'where') return true
    } else if (
      !WRAPPERS.has(parent?.type) &&
      !(parent?.type === 'CallExpression' && parent.callee === node)
    )
      return false
    node = parent
  }
}

/** A delete or update rule of eslint-plugin-drizzle that looks for the where on the reported chain. */
export const drizzleChainRule = (rule) => ({
  ...rule,
  create(context) {
    const report = (problem) => {
      if (!chainHasWhere(problem.node)) context.report(problem)
    }
    const { MemberExpression } = rule.create(
      Object.create(context, { report: { value: report } }),
    )
    return {
      MemberExpression(node) {
        MemberExpression(FORGET)
        MemberExpression(node)
      },
    }
  },
})
