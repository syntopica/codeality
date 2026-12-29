import { blendOver } from '@/color/blendOver.js'
import { contrastRatio } from '@/color/contrastRatio.js'
import type { Rgba } from '@/model/Rgba.js'

/** The contrast of the most visible of these paints on `backdrop`: enough to make a shape out. */
export const bestContrastOf = (paints: Rgba[], backdrop: Rgba): number =>
  Math.max(
    ...paints.map((paint) =>
      contrastRatio(blendOver(paint, backdrop), backdrop),
    ),
  )
