import rule from '@/rules/no-hidden-top-level-declarations.js'
import { runRuleTest } from '@tests/rule-testers/runRuleTest.js'

// Every form that exports a declaration apart from the declaration itself, and
// the files whose declarations nothing can export.
runRuleTest('no-hidden-top-level-declarations export forms', rule, {
  valid: [
    ...[
      `export default memo(Foo, areEqual)`,
      `export default memo(forwardRef(Foo), areEqual)`,
      `export default withAuth(Foo, { role: 'admin' })`,
      `export default Foo satisfies Meta`,
      `export default Foo as Meta`,
      `export = Foo`,
      `module.exports = Foo`,
      `module.exports = { Foo }`,
    ].map((exported) => ({ code: `function Foo() {}\n${exported}` })),
    {
      code: `type Props = { title: string }\nconst { title } = Astro.props`,
      filename: '/src/components/Card.astro',
    },
    {
      code: `const meta = {}\nexport default meta\ntype Story = StoryObj<typeof meta>`,
      filename: '/src/Button.stories.tsx',
    },
    ...['/app/vite.config.mts', '/app/env.d.mts', '/app/env.d.cts'].map(
      (filename) => ({ code: `const internal = 1`, filename }),
    ),
  ],
  invalid: [
    `export default memo(Bar, Foo)`,
    `exports.other = Foo`,
    `module.other = Foo`,
    `module.exports = { ...Foo }`,
    `Foo()`,
  ].map((statement) => ({
    code: `function Foo() {}\n${statement}`,
    errors: [{ messageId: 'hiddenDeclaration' as const }],
  })),
})
