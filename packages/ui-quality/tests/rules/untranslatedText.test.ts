import { describe, expect, it } from 'vitest'

import { untranslatedText } from '@/rules/untranslatedText.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const reportedOn = (lang: string, text: string): number =>
  untranslatedText(
    snapshotOf([elementBox({ id: 0, text })], { lang }),
    ruleContext(),
  ).length

describe('untranslatedText', () => {
  it.each(['ca', 'ca-ES', 'gl', 'es', 'it', 'pt'])(
    'accepts "No" on a page in %s, where it is a native word',
    (lang) => {
      expect(reportedOn(lang, 'No')).toBe(0)
    },
  )
  it('reports "No" in German and "Yes" in Catalan', () => {
    expect(reportedOn('de', 'No')).toBe(1)
    expect(reportedOn('ca', 'Yes')).toBe(1)
  })
})
