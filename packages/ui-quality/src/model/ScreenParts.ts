/** The parts sibling screens share, as one screen lays them out at rest; null where it has none. */
export type ScreenParts = {
  /** The controls above the main list, left to right, named by kind and first word. */
  toolbar: string | null
  /** Whether rows of the main list carry a checkbox. */
  checkboxes: 'present' | 'absent' | null
  /** Height in px of the block around the page heading. */
  headerHeight: number | null
  /** How the selected tab is marked: underline, pill, filled or plain. */
  tabStyle: string | null
  /** Where the first filled button sits: which third, and in the header or below it. */
  primaryPlace: string | null
}
