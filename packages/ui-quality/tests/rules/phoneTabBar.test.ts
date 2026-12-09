import { expect, it } from 'vitest'

import { textOcclusion } from '@/rules/textOcclusion.js'
import { touchTarget } from '@/rules/touchTarget.js'
import { elementBox } from '@tests/elementBox.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

it('allows a task button to scroll clear of a fixed phone navigation button', () => {
  const button = elementBox({
    id: 0,
    tag: 'button',
    text: 'Complete',
    tappable: true,
    x: 35,
    y: 743,
    width: 86,
    height: 44,
    tapWidth: 86,
    tapHeight: 44,
  })
  const bar = elementBox({
    id: 1,
    tag: 'nav',
    position: 'fixed',
    y: 779,
    width: 390,
    height: 65,
  })
  const dashboard = elementBox({
    id: 2,
    parent: 1,
    tag: 'button',
    text: 'Dashboard',
    tappable: true,
    x: 4,
    y: 784,
    width: 96,
    height: 56,
    tapWidth: 96,
    tapHeight: 56,
  })
  const snapshot = snapshotOf([button, bar, dashboard], {
    screen: {
      route: '/tasks',
      viewport: { width: 390, height: 844 },
      colorScheme: 'light',
    },
    documentHeight: 4628,
    viewportHeight: 844,
  })
  expect(touchTarget(snapshot, ruleContext())).toEqual([])
  expect(
    touchTarget({ ...snapshot, documentHeight: 844 }, ruleContext()),
  ).toHaveLength(1)
  expect(textOcclusion(snapshot, ruleContext())).toEqual([])
})
