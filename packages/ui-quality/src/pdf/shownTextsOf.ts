import type { PdfDrawing } from '@/pdf/PdfDrawing.js'
import type { PdfOperatorCodes } from '@/pdf/PdfOperatorCodes.js'
import type { PdfShownText } from '@/pdf/PdfShownText.js'

/** Reads a page's drawing list, following the rendering mode of its text. */
export const shownTextsOf = (
  { fnArray, argsArray }: PdfDrawing,
  ops: PdfOperatorCodes,
): PdfShownText[] => {
  const shown: PdfShownText[] = []
  const saved: number[] = []
  let mode = 0
  for (const [index, operator] of fnArray.entries()) {
    const [argument] = (argsArray[index] ?? []) as [unknown]
    if (operator === ops.save || operator === ops.paintFormXObjectBegin)
      saved.push(mode)
    else if (operator === ops.restore || operator === ops.paintFormXObjectEnd)
      mode = saved.pop() ?? 0
    else if (operator === ops.setTextRenderingMode) mode = argument as number
    else if (operator === ops.showText)
      shown.push({ glyphs: argument as PdfShownText['glyphs'], mode })
  }
  return shown
}
