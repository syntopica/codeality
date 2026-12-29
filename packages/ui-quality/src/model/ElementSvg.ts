import type { Rgba } from '@/model/Rgba.js'

/** What the probe reads of an icon. */
export type ElementSvg = {
  /** For an svg, a hash of its markup less presentational attributes; empty otherwise. */
  svgDigest: string
  /** For an svg, `fill` or `stroke` by how its first shape is painted; empty otherwise. */
  svgPaint: string
  /** For an svg, the colours its shapes paint; empty without shapes, null when one is a gradient; absent in older snapshots. */
  svgColors?: Rgba[] | null
  /** For an svg, the class, data attributes and sprite reference its icon set names it by; absent in older snapshots. */
  svgName?: string
}
