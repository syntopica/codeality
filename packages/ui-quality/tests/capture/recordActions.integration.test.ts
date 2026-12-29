import { chromium } from 'playwright'
import { describe, expect, it } from 'vitest'

import { actionsBehindMenusOf } from '@/capture/actionsBehindMenusOf.js'

const actionsOf = async (html: string): Promise<string[]> => {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  await page.setContent(html)
  const actions = await actionsBehindMenusOf(page)
  await browser.close()
  return actions
}

describe('the names of actions', () => {
  it('leaves record data out of the names', async () => {
    const row = (who: string): string =>
      `<tr><td><input type="checkbox" aria-label="Select ${who}"></td><td><a href="/p/1">${who}</a></td><td><a href="mailto:x@example.com">x@example.com</a></td><td><a href="/e">Edit</a> <button aria-label="Remove ${who}">×</button> <button>Archive</button></td></tr>`
    const actions =
      await actionsOf(`<nav><ul><li><a href="/h">Home</a></li><li><a href="/r">Reports</a></li></ul></nav>
      <table><thead><tr><th><input type="checkbox" aria-label="Select all"></th></tr></thead><tbody>${row('Ada Byron')}${row('Alan Kay')}</tbody></table>
      <ul><li><input type="checkbox" aria-label="Select Grace Ho"> Grace Ho</li></ul>
      <a href="mailto:owner@example.com">owner@example.com</a> <a href="tel:+34600111222">+34 600 111 222</a>`)
    expect(actions.sort()).toEqual([
      'Archive',
      'Edit',
      'Home',
      'Reports',
      'Select all',
      'email address',
      'phone number',
    ])
  }, 30_000)
})
