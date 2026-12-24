import rule from '@/rules/view-logic-separation.js'
import { runRuleTest } from '@tests/rule-testers/runRuleTest.js'

// Which functions count as views: custom hooks are not, and components wrapped
// in memo or forwardRef are.
const COUNTER_FILE = '/src/components/Counter.tsx'
const THING_FILE = '/src/components/Thing.tsx'

runRuleTest('view-logic-separation component detection', rule, {
  assertionOptions: {
    requireData: true,
  },
  valid: [
    {
      code: `
        export function useThing() {
          const [value, setValue] = useState(0)
          const reset = () => setValue(0)
          return { value, reset }
        }
      `,
      filename: THING_FILE,
    },
    {
      code: `export const useThing = () => React.useState(0)`,
      filename: THING_FILE,
    },
    // Only .tsx files hold views; a component-shaped function in .ts is not one.
    {
      code: `
        export function Widget() {
          const [value] = useState(0)
          const reset = () => value
          return reset
        }
      `,
      filename: '/src/components/widget.ts',
    },
    {
      code: `export function use2FA() { return useState(false) }`,
      filename: '/src/hooks/use2FA.tsx',
    },
    // Neither the pages router's data functions nor a Server Action is a view.
    {
      code: `
        export function getStaticProps() {
          const toSlug = (value: string) => value.toLowerCase()
          return toSlug('A')
        }
        export default function Blog() { return <p /> }
      `,
      filename: '/pages/blog.tsx',
    },
    {
      code: `
        export default function Page() {
          async function createPost(formData: FormData) {
            'use server'
            const read = () => formData.get('a')
            return read()
          }
          return <form action={createPost} />
        }
      `,
      filename: '/app/page.tsx',
    },
    // The second argument of memo compares props; it renders nothing.
    {
      code: `export const Card = memo(Base, function same(a, b) { const eq = () => a === b; return eq() })`,
      filename: THING_FILE,
    },
  ],
  invalid: [
    {
      code: `export function Counter() {
  const [count] = React.useState(0)
  return <div>{count}</div>
}`,
      filename: COUNTER_FILE,
      errors: [
        {
          messageId: 'noReactHooks',
          data: { name: 'useState', componentName: 'Counter' },
          line: 2,
          column: 19,
        },
      ],
    },
    {
      code: `export const Counter = memo(() => {
  const [count] = useState(0)
  return <div>{count}</div>
})`,
      filename: COUNTER_FILE,
      errors: [
        {
          messageId: 'noReactHooks',
          data: { name: 'useState', componentName: 'Counter' },
          line: 2,
          column: 19,
        },
      ],
    },
    {
      code: `export default React.forwardRef(function Input(props, ref) {
  useEffect(() => {}, [])
  return <input ref={ref} />
})`,
      filename: '/src/components/Input.tsx',
      errors: [
        {
          messageId: 'noReactHooks',
          data: { name: 'useEffect', componentName: 'Input' },
          line: 2,
          column: 3,
        },
      ],
    },
    ...[
      `export const Card = memo(forwardRef(function X() { useState(0) }))`,
      `function card() { useState(0) }\nexport default card`,
      `export default function card() { useState(0) }`,
    ].map((code) => ({
      code,
      filename: '/src/card.tsx',
      errors: [
        {
          messageId: 'noReactHooks' as const,
          data: { name: 'useState', componentName: 'Card' },
        },
      ],
    })),
    // The suggested hook has a name React accepts.
    ...[
      [`export default () => { useState(0) }`, 'BillingForm'],
      [
        `export function editor() {}; export default memo(() => { useState(0) })`,
        'BillingForm',
      ],
      [`export function Editor() { useState(0) }`, 'Editor'],
    ].map(([code = '', componentName = '']) => ({
      code,
      filename: '/src/billing-form.tsx',
      errors: [
        {
          messageId: 'noReactHooks' as const,
          data: { name: 'useState', componentName },
        },
      ],
    })),
    {
      code: `'use client'\nexport function Form() { const submit = () => {}; return <form onSubmit={submit} /> }`,
      filename: '/src/Form.tsx',
      errors: [{ messageId: 'noInlineHandlers', data: { name: 'submit' } }],
    },
  ],
})
