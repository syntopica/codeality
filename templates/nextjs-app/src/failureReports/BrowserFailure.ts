/** All that leaves the browser about an error: no message, user or real URL. */
export type BrowserFailure = {
  type: string
  route: string
  frames: { file: string; line: number; column: number }[]
}
