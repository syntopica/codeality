/** The characters a page draws, in drawing order, without its spaces. */
export type PaintedCharacters = {
  text: string
  /** One for each character of `text`: drawn without ink. */
  hidden: boolean[]
}
