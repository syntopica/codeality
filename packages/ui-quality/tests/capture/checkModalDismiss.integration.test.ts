import { describe, expect, it } from 'vitest'

import { checkModalDismiss } from '@/capture/checkModalDismiss.js'
import { withPage } from '@tests/withPage.js'

const STYLE = `<style>
  body { margin: 0 }
  .shell { position: absolute; inset: 0 }
  .banner { position: fixed; left: 0; right: 0; bottom: 0; height: 120px; background: white }
  .overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.5) }
  .panel { position: fixed; top: 0; right: 0; bottom: 0; width: 400px; background: white }
</style>`
const CONTENT = '<div class="shell"><main><h1>Orders</h1></main></div>'
const BANNER =
  '<div class="banner" role="dialog" aria-label="Cookies">We use cookies <button>Accept</button></div>'
const DRAWER = 'Order 29 <button>Close</button></div>'
const OPEN = `<button id="open" style="position: fixed; top: 0; left: 0" onclick="layer.hidden = false">Open</button>`
const CLOSES = `<script>
  const close = () => { layer.hidden = true }
  document.querySelector('.overlay').addEventListener('click', close)
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') close() })
</script>`
const layer = (attributes: string, hidden = ''): string =>
  `<div id="layer" ${hidden}><div class="overlay"></div><div class="panel" ${attributes}>${DRAWER}</div>`

const subjectsOf = async (
  body: string,
  clicks: string[] = [],
): Promise<string[]> =>
  withPage(async (page) => {
    await page.setContent(`<!doctype html>${STYLE}${CONTENT}${body}`)
    for (const click of clicks) await page.click(click)
    const failures = await checkModalDismiss(page, clicks)
    return failures.map((failure) => failure.subject)
  })

describe('checkModalDismiss', () => {
  it.each([
    ['a cookie banner', BANNER],
    [
      'a dialog opened with show()',
      '<dialog open>Chat <button>Send</button></dialog>',
    ],
  ])('leaves %s alone', async (_name, body) => {
    expect(await subjectsOf(body)).toEqual([])
  })
  it.each([
    ['declared modal', 'role="dialog" aria-modal="true"'],
    ['with only the role over a backdrop', 'role="dialog"'],
  ])('reports a drawer %s that ignores Escape', async (_name, attributes) => {
    expect(await subjectsOf(layer(attributes))).toEqual(['div.panel'])
  })
  it('reports a dialog longer than two windows in a scrolling overlay', async () => {
    expect(
      await subjectsOf(
        `<div class="overlay" style="overflow: auto"><div id="long" role="dialog" style="width: 400px; height: 2400px; margin: 40px auto; background: white">Terms</div></div>`,
      ),
    ).toEqual(['div#long'])
  })
  it('reports the drawer under a cookie banner that lies on its backdrop', async () => {
    expect(
      await subjectsOf(`${layer('role="dialog"')}</div>${BANNER}`),
    ).toEqual(['div.panel'])
  })
  it('reports a native modal that refuses to close', async () => {
    expect(
      await subjectsOf(
        `<dialog id="native">Order 29 <button>Close</button></dialog><script>
          native.addEventListener('cancel', (event) => event.preventDefault())
          native.showModal()
        </script>`,
      ),
    ).toEqual(['dialog#native'])
  })
  it('does not take the banner left on screen for the drawer that closed', async () => {
    const body = `${OPEN}${BANNER}${layer('role="dialog"', 'hidden')}${CLOSES}`
    expect(await subjectsOf(body, ['#open'])).toEqual([])
  })
})
