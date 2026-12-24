/** One thing a box lays out: a child or the box's own text, in document px. */
export type ContentItem = {
  left: number
  right: number
  top: number
  bottom: number
  /** The width its content needs; null when that cannot be told. */
  needs: number | null
}
