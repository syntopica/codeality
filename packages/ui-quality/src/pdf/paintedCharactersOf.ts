import { comparableText } from '@/pdf/comparableText.js'
import { INVISIBLE_TEXT_MODE } from '@/pdf/INVISIBLE_TEXT_MODE.js'
import type { PaintedCharacters } from '@/pdf/PaintedCharacters.js'
import type { PdfShownText } from '@/pdf/PdfShownText.js'

export const paintedCharactersOf = (
  shown: PdfShownText[],
): PaintedCharacters => {
  const painted: PaintedCharacters = { text: '', hidden: [] }
  for (const { glyphs, mode } of shown) {
    const drawn = comparableText(
      glyphs
        .map((glyph) =>
          typeof glyph === 'number' ? '' : (glyph.unicode ?? ''),
        )
        .join(''),
    )
    painted.text += drawn
    for (let unit = 0; unit < drawn.length; unit += 1)
      painted.hidden.push(mode === INVISIBLE_TEXT_MODE)
  }
  return painted
}
