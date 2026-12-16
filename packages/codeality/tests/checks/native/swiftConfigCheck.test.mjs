import { describe, expect, it } from 'vitest'

import { swiftConfigCheck } from '../../../src/checks/swift/swiftConfigCheck.mjs'
import { readReference } from '../../../src/config/readReference.mjs'
import { briefFindings } from '../briefFindings.mjs'
import { projectCtx } from '../projectCtx.mjs'

const run = async (files) => swiftConfigCheck.inspect(await projectCtx(files))
const shipped = await readReference('swiftlint')

describe('swift:config', () => {
  it('passes the files codeality-swift ships', async () => {
    expect(
      await run({ '.swift-format': '{}', '.swiftlint.yml': shipped }),
    ).toEqual([])
  })

  it('reports missing files and rules disabled without a reason', async () => {
    expect(briefFindings(await run({}))).toEqual([
      '.swift-format error',
      '.swiftlint.yml error',
    ])
    expect(
      briefFindings(
        await run({
          '.swift-format': '{}',
          '.swiftlint.yml':
            'disabled_rules:\n  - colon\n  - force_cast\n  - todo # tracked in tadu\n',
        }),
      ),
    ).toEqual(['force_cast error', 'todo info'])
  })
})
