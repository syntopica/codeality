/**
 * A console message as one readable line: printf placeholders (`%c`, `%s`)
 * and their CSS arguments dropped, whitespace collapsed.
 */
export const consoleMessageText = (message: string): string =>
  message
    .replaceAll(/%[csdifoO]/g, '')
    .replaceAll(/(?:background|color|border-radius)\s*:[^;]*;?/g, '')
    .replaceAll(/\s+/g, ' ')
    .trim()
