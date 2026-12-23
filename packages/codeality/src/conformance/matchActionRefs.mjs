const USES = /^[^\S\n]*(?:-[^\S\n]*)?uses:[^\S\n]*['"]?([^'"\s#]+)['"]?/gm

/** The `uses: <ref>` lines of a workflow that is not valid YAML. */
export function matchActionRefs(text) {
  return [...text.matchAll(USES)].map((match) => ({
    ref: match[1],
    line: text.slice(0, match.index).split('\n').length,
  }))
}
