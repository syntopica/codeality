import type { ConsoleMessage } from 'playwright'
import { describe, expect, it } from 'vitest'

import { consoleErrorText } from '@/capture/consoleErrorText.js'

const PAGE = 'https://app.test/orders'

const textFor = (url: string, text = 'Failed to load resource: 404') =>
  consoleErrorText(
    { text: () => text, location: () => ({ url }) } as ConsoleMessage,
    PAGE,
  ).replace('Failed to load resource: 404: ', '')

describe('consoleErrorText', () => {
  it.each([
    ['https://app.test/a/b.js?v=12', '/a/b.js?v'],
    ['https://cdn.test/a.js', 'https://cdn.test/a.js'],
    ['https://app.test/ajax?action=list&id=7', '/ajax?action=list&id'],
    ['https://app.test/reset/qZkVjXpWmTrBnYhLgFdS', '/reset/<id>'],
    ['blob:https://app.test/3f2b8c1e-9a4d-4e7b-8f10-2d5c6a7b8e90', 'blob:'],
    ['data:image/png;base64,AAAA', 'data:'],
  ])('writes %s as %s', (url, address) => {
    expect(textFor(url)).toBe(address)
  })
  it('leaves any other message as it was logged', () => {
    expect(textFor('https://app.test/a.js', 'Boom')).toBe('Boom')
  })
})
