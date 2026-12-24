/** How many lines further `text` ends than it starts. */
export const lineBreaksIn = (text: string): number =>
  text.match(/\n/g)?.length ?? 0
