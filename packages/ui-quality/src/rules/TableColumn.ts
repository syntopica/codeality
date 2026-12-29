/** One column of a run of rows: what its cells cut and what they all leave unused. */
export type TableColumn = {
  index: number
  /** The header's text in quotes, else the column's position. */
  name: string
  /** Some cell or the header holds text: an empty column may hold hidden controls. */
  named: boolean
  cut: number
  slack: number
  selector: string
  signature: string
}
