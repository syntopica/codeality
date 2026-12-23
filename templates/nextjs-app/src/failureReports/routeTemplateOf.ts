/**
 * The path with every segment that is not a plain route word replaced, so ids
 * and link tokens never leave the browser.
 */
export function routeTemplateOf(url: string): string {
  return new URL(url).pathname
    .split('/')
    .map((part) => (/^(?:[a-z][a-z-]{0,30})?$/.test(part) ? part : '*'))
    .join('/')
}
