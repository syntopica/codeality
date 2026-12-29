/** The script names a `run-s` glob names: `*` stops at a colon, `**` does not. */
export function matchingScripts(glob, names) {
  if (!glob.includes('*')) return names.includes(glob) ? [glob] : []
  const source = glob
    .replace(/\*{3,}/g, '**')
    .split('**')
    .map((part) =>
      part
        .split('*')
        .map((text) => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
        .join('[^:]*'),
    )
    .join('.*')
  // eslint-disable-next-line security/detect-non-literal-regexp -- escaped above
  const pattern = new RegExp(`^${source}$`)
  return names.filter((name) => pattern.test(name))
}
