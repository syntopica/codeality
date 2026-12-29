import type { ConsoleMessage } from 'playwright'

import { FAILED_REQUEST_TEXT } from '@/rules/FAILED_REQUEST_TEXT.js'
import { OPAQUE_ID } from '@/rules/OPAQUE_ID.js'
import { valuelessPath } from '@/rules/valuelessPath.js'

/**
 * What a logged error says. Chromium words every failed request alike, so the
 * address is added: the path with its query keys, and the origin too when it is
 * not the page's. Opaque ids and query values stay out: they can be secrets,
 * and they change between runs. A `blob:` or `data:` address is only its scheme.
 */
export const consoleErrorText = (
  message: ConsoleMessage,
  pageUrl: string,
): string => {
  const text = message.text()
  const { url } = message.location()
  if (!text.startsWith(FAILED_REQUEST_TEXT) || !url) return text
  const { protocol, origin, pathname, search } = new URL(url)
  if (!protocol.startsWith('http')) return `${text}: ${protocol}`
  const path = pathname
    .split('/')
    .map((segment) => (OPAQUE_ID.test(segment) ? '<id>' : segment))
    .join('/')
  const site = origin === new URL(pageUrl).origin ? '' : origin
  return `${text}: ${site}${valuelessPath(`${path}${search}`)}`
}
