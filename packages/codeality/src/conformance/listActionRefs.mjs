// `uses: owner/repo@ref` in a workflow. Local (`./.github/actions/x`) and
// container (`docker://`) references have no tag to move and are skipped.
const USES = /^[^\S\n]*(?:-[^\S\n]*)?uses:[^\S\n]*['"]?([^'"\s#]+)['"]?/gm

/**
 * Every remote action a workflow's text uses, as `{ ref, line, pinned }`,
 * `pinned` when the reference is a full commit. Read as text, so a workflow
 * that is not valid YAML is still checked.
 */
export function listActionRefs(text) {
  return [...text.matchAll(USES)]
    .map((match) => ({
      ref: match[1],
      line: text.slice(0, match.index).split('\n').length,
      pinned: /@[0-9a-f]{40}$/.test(match[1]),
    }))
    .filter(({ ref }) => !ref.startsWith('./') && !ref.startsWith('docker://'))
}
