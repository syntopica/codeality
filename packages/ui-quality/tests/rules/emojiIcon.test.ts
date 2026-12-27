import { describe, expect, it } from 'vitest'

import { emojiIcon } from '@/rules/emojiIcon.js'
import { elementBox } from '@tests/elementBox.js'
import { listOf } from '@tests/listOf.js'
import { subjectsOf } from '@tests/subjectsOf.js'

describe('emojiIcon', () => {
  const caption = (tag: string, text: string) =>
    subjectsOf(emojiIcon, [elementBox({ id: 0, tag, text, selector: tag })])

  it.each([
    ['h2', '🚀 Launch'],
    ['button', '✉️ Send'],
    ['button', '⚡Run'],
  ])('reports a %s that says %s', (tag, text) => {
    expect(caption(tag, text)).toEqual([tag])
  })
  it.each([
    ['h2', 'Launch 🚀'],
    ['button', '👍 3'],
    ['button', '🇪🇸 Spanish'],
    ['button', '© Rights'],
    ['button', '3 files'],
    ['a', '🚀 Our launch party'],
    ['p', '🚀 Launch'],
  ])('leaves a %s that says %s alone', (tag, text) => {
    expect(caption(tag, text)).toEqual([])
  })
  it('reports a list whose every row starts with one', () => {
    const rows = (withEmoji: number) =>
      listOf(4, () => ({ text: 'Orders', x: 40 })).flatMap((box) =>
        box.tag === 'li' && box.id < withEmoji * 2
          ? [
              box,
              elementBox({
                id: box.id + 100,
                parent: box.id,
                y: box.y,
                text: '📦',
                selector: 'icon',
              }),
            ]
          : [box],
      )
    expect(subjectsOf(emojiIcon, rows(4))).toEqual(['icon'])
    expect(subjectsOf(emojiIcon, rows(2))).toEqual([])
  })
})
