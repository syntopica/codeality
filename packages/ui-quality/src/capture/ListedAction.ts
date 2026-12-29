/** A button, link or checkbox on screen; `opener` marks one that may open a menu. */
export type ListedAction = {
  name: string
  opener: number | null
  /** The tags leading to it: the same in every row of a list, not in its header. */
  place: string
}
