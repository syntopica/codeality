import type { BlockKeyword } from '@/sql/BlockKeyword.js'
import { topLevelWordEnd } from '@/sql/topLevelWordEnd.js'

/** The control word that opens `text` in PL/pgSQL, and how far its head (`if ... then`, `for ... loop`) reaches; undefined at a plain statement. */
export const openingKeyword = (text: string): BlockKeyword | undefined => {
  const [head, own, untilThen, untilLoop] =
    /^(?:(<<[^>]*>>|declare\b|begin\b|else\b)|(exception\s+when|if|else?if|case|when)\b|(for|foreach|while|loop)\b)/i.exec(
      text,
    ) ?? []
  if (head === undefined) return undefined
  if (own !== undefined) return { word: own.toLowerCase(), length: head.length }
  const length = topLevelWordEnd(
    text,
    untilThen === undefined ? 'loop' : 'then',
  )
  const word = (untilThen ?? untilLoop ?? '').toLowerCase().split(/\s/)[0]
  return length === undefined || word === undefined
    ? undefined
    : { word, length }
}
