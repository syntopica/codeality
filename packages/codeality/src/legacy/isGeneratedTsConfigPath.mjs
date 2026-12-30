/**
 * Whether a tsconfig path points into build output a framework regenerates: a
 * dot-directory, never a file anyone authored and never one that could extend
 * a shared preset. `./` and `../` are not directories of that kind, and the
 * dot-directories of Storybook, VitePress and VuePress are written by hand.
 */
export function isGeneratedTsConfigPath(path) {
  return /(?:^|\/)\.(?!\.?\/|(?:storybook|vitepress|vuepress|config)\/)[^/]+\//.test(
    path,
  )
}
