import { parse } from '@babel/parser'
import type { File } from '@babel/types'

/** The syntax tree of a test or setup file, or undefined when it does not parse. */
export const parseSource = (file: string, source: string): File | undefined => {
  try {
    return parse(source, {
      sourceType: 'unambiguous',
      plugins: [
        'typescript',
        ...(/\.[cm]?ts$/.test(file) ? ([] as const) : (['jsx'] as const)),
        'decorators-legacy',
      ],
    })
  } catch {
    return undefined
  }
}
