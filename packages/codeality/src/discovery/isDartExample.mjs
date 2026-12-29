import { basename } from 'node:path'

// `path: ..`, in block or flow form.
const ON_PARENT = /\bpath:\s*(["']?)\.\.\/?\1\s*(?:[#},]|$)/m

/**
 * Whether a pubspec is the `example/` that pub.dev asks a package for: it sits
 * beside the package and depends on it by path, so it is no project of its own.
 */
export function isDartExample(dir, pubspec, parentPubspec) {
  return (
    basename(dir) === 'example' &&
    parentPubspec != null &&
    ON_PARENT.test(pubspec)
  )
}
