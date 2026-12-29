/**
 * The commands of a shell or YAML text as word lists: one per line and per
 * `&&`, `||`, `;`, `|` or `&` part, quotes removed.
 */
export function shellWords(text) {
  return text
    .replace(/\\\r?\n/g, ' ')
    .replace(/["'`]/g, '')
    .replace(/[()<>]/g, ' ')
    .split(/&&|\|\||[;&|\n]/)
    .map((command) => command.split(/\s+/).filter(Boolean))
    .filter((words) => words.length)
}
