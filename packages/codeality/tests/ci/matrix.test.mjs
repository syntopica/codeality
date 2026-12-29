import { describe, expect, it } from 'vitest'

import { parseWorkflow } from '../../src/ci/parseWorkflow.mjs'
import { traceWorkflows } from '../../src/ci/traceWorkflows.mjs'

const commands = (matrix, run) =>
  traceWorkflows([
    parseWorkflow({
      name: 'ci.yml',
      text: `on: push\njobs:\n  ci:\n    strategy:\n      matrix: ${matrix}\n    steps:\n      - run: ${run}\n`,
    }),
  ]).commands.map(({ text }) => text)

describe('matrix values in run steps', () => {
  it('gives one line per value, include entries too', () => {
    expect(
      commands(
        '{ task: [lint, test], include: [{ task: type-check }] }',
        'pnpm run ${{ matrix.task }}',
      ),
    ).toEqual(['pnpm run lint\npnpm run test\npnpm run type-check'])
  })

  it('combines two keys and leaves a computed matrix alone', () => {
    expect(
      commands(
        '{ a: [lint], b: [web, api] }',
        'pnpm -C ${{matrix.b}} ${{ matrix.a }}',
      ),
    ).toEqual(['pnpm -C web lint\npnpm -C api lint'])
    expect(
      commands(
        "{ task: '${{ fromJSON(needs.x.outputs.y) }}' }",
        'pnpm ${{ matrix.task }}',
      ),
    ).toEqual(['pnpm ${{ matrix.task }}'])
  })

  it('stops at the 256 jobs GitHub allows', () => {
    const keys = ['a', 'b', 'c', 'd', 'e', 'f']
    const values = Array.from({ length: 12 }, (_, index) => index).join(', ')
    const [text] = commands(
      `{ ${keys.map((key) => `${key}: [${values}]`).join(', ')} }`,
      `run ${keys.map((key) => `\${{ matrix.${key} }}`).join(' ')}`,
    )
    expect(text.split('\n')).toHaveLength(144)
  })
})
