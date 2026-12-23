import { routeWords } from './routeWords'

/** The path with every segment that is not a known route word replaced. */
export function routeTemplateOf(pathname: string): string {
  return pathname
    .split('/')
    .map((part) => (part === '' || routeWords.has(part) ? part : '*'))
    .join('/')
}
