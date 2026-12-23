/**
 * The fixed words of this app's routes, such as `orders` and `settings`. Only
 * these are named in a browser report. Any other segment is sent as `*`, since
 * a user name or a slug can look like a route word. Add yours here.
 */
export const routeWords: ReadonlySet<string> = new Set(['api'])
