import type { ConsoleMessage } from 'playwright'

/**
 * What a logged error says. Chromium words every failed request alike ("Failed
 * to load resource"), so the address is added, without its query: the path,
 * and the origin too when it is not the page's.
 */
export const consoleErrorText = (
  message: ConsoleMessage,
  pageUrl: string,
): string => {
  const text = message.text()
  const { url } = message.location()
  if (!text.startsWith('Failed to load resource') || !url) return text
  const { origin, pathname } = new URL(url)
  return `${text}: ${origin === new URL(pageUrl).origin ? '' : origin}${pathname}`
}
