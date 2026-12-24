import rule from '@/rules/one-primary-unit.js'
import { runRuleTest } from '@tests/rule-testers/runRuleTest.js'

// Files whose framework reads several exports from the one file, and units
// that carry two names.
const COMPONENT = `export function Foo() {}`
const extraUnit = [{ messageId: 'multiplePrimaryUnits' as const }]

runRuleTest('one-primary-unit contracts', rule, {
  valid: [
    {
      code: `export const maxDuration = 60\nexport const dynamicParams = false\nexport const experimental_ppr = true\nexport default function Page() {}`,
      filename: '/src/app/page.tsx',
    },
    {
      code: `export const alt = ''\nexport const size = {}\nexport const contentType = ''\nexport function generateImageMetadata() {}\nexport default function Image() {}`,
      filename: '/src/app/opengraph-image.tsx',
    },
    {
      code: `export function register() {}\nexport const onRequestError = () => {}`,
      filename: '/src/instrumentation.ts',
    },
    {
      code: `export const boot = 1\nexport const onRouterTransitionStart = () => {}`,
      filename: '/src/instrumentation-client.ts',
    },
    ...['sitemap', 'robots', 'manifest'].map((name) => ({
      code: `export const revalidate = 60\nexport function generateSitemaps() {}\nexport default function build() {}`,
      filename: `/src/app/${name}.ts`,
    })),
    {
      code: `export function getStaticProps() {}\nexport function getStaticPaths() {}\nexport default function About() {}`,
      filename: '/pages/about.tsx',
    },
    {
      code: `export const prerender = false\nexport const GET = () => {}\nexport const POST = () => {}`,
      filename: '/src/pages/api/items.ts',
    },
    {
      code: `export default meta\nexport const Primary = {}\nexport const Secondary = {}`,
      filename: '/src/Button.stories.tsx',
    },
    {
      code: `export default function f(a: string): void\nexport default function f(a: number): void\nexport default function f(a: unknown) {}`,
    },
    { code: `${COMPONENT}\nexport default Foo` },
    { code: `${COMPONENT}\nexport default memo(Foo)` },
    { code: `export default Foo\n${COMPONENT}` },
    { code: `function Foo() {}\nexport { Foo }\nexport default Foo` },
  ],
  invalid: [
    { code: `${COMPONENT}\nexport default Bar`, errors: extraUnit },
    { code: `${COMPONENT}\nexport default memo(Bar)`, errors: extraUnit },
    {
      code: `export { Foo } from './Foo'\nexport default Foo`,
      errors: extraUnit,
    },
    // The contract belongs to the file that has it.
    {
      code: `export const maxDuration = 60\nexport function run() {}`,
      filename: '/src/run.ts',
      errors: extraUnit,
    },
    {
      code: `export function getStaticProps() {}\nexport function load() {}`,
      filename: '/src/load.ts',
      errors: extraUnit,
    },
  ],
})
