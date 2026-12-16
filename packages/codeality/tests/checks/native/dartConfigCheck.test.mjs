import { describe, expect, it } from 'vitest'

import { dartConfigCheck } from '../../../src/checks/dart/dartConfigCheck.mjs'
import { dartToolPins } from '../../../src/dart/dartToolPins.mjs'
import { briefFindings } from '../briefFindings.mjs'
import { projectCtx } from '../projectCtx.mjs'

const run = async (files, options) =>
  dartConfigCheck.inspect(await projectCtx(files, options))

describe('dart:config', () => {
  it('accepts an include that goes through a local file', async () => {
    expect(
      await run(
        {
          'app/analysis_options.yaml': 'include: ../analysis_options.yaml\n',
          'analysis_options.yaml':
            'include: package:codeality_lints/flutter.yaml\n',
        },
        { project: 'app' },
      ),
    ).toEqual([])
  })

  it('reports a missing include and weaker settings', async () => {
    expect(
      briefFindings(
        await run({
          'analysis_options.yaml': `include: package:lints/recommended.yaml
analyzer:
  language:
    strict-casts: false
  errors:
    # Generated code declares it.
    invalid_annotation_target: ignore

    unused_import: ignore
    todo: warning
linter:
  rules:
    avoid_print: false # a CLI prints
    prefer_single_quotes: true
`,
        }),
      ),
    ).toEqual([
      'avoid_print info',
      'include error',
      'invalid_annotation_target info',
      'strict-casts error',
      'unused_import error',
    ])
  })

  it('reads the pin of every job', () => {
    const codealityWorkflow = `
      run: dart pub global activate codeality_dart 0.2.0
      run: dart pub global activate codeality_dart 0.1.0
      run: dart pub global activate codeality_dart 0.1.0
`
    expect(
      dartToolPins({ pubspec: '', codealityWorkflow }).map((p) => p.pinned),
    ).toEqual(['0.2.0', '0.1.0'])
  })
})
