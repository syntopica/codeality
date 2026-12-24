import { describe, expect, it } from 'vitest'

import { bareUrl } from '@/rules/bareUrl.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

describe('bareUrl', () => {
  it('reports an address in plain text and accepts one inside a link', () => {
    const elements = [
      elementBox({
        id: 0,
        tag: 'p',
        text: 'Mira https://example.com/artistas',
      }),
      elementBox({ id: 1, tag: 'a', text: 'https://example.com' }),
      elementBox({ id: 2, tag: 'a' }),
      elementBox({
        id: 3,
        parent: 2,
        tag: 'span',
        text: 'https://example.com/x',
      }),
      elementBox({ id: 4, tag: 'p', text: 'no address here' }),
    ]
    const findings = bareUrl(snapshotOf(elements), ruleContext())
    expect(findings.map((finding) => finding.subject)).toEqual(['#e0'])
  })
  it('accepts an address inside a control, where a link would nest', () => {
    const elements = [
      elementBox({ id: 0, tag: 'summary' }),
      elementBox({
        id: 1,
        parent: 0,
        tag: 'code',
        text: 'https://example.com/a',
      }),
      elementBox({ id: 2, tag: 'button' }),
      elementBox({
        id: 3,
        parent: 2,
        tag: 'span',
        text: 'https://example.com/b',
      }),
    ]
    expect(bareUrl(snapshotOf(elements), ruleContext())).toEqual([])
  })
  it('accepts an address in code, and reports the one in the text beside it', () => {
    const curl = 'curl https://api.example.com/v1/users'
    const elements = [
      elementBox({ id: 0, tag: 'pre' }),
      elementBox({ id: 1, parent: 0, tag: 'code', text: curl }),
      elementBox({ id: 2, parent: 1, tag: 'span', text: curl }),
      elementBox({ id: 3, tag: 'button', text: 'https://example.com/c' }),
      elementBox({ id: 4, tag: 'p', text: 'See https://example.com/docs' }),
    ]
    expect(
      bareUrl(snapshotOf(elements), ruleContext()).map(
        (finding) => finding.subject,
      ),
    ).toEqual(['#e4'])
  })
})
