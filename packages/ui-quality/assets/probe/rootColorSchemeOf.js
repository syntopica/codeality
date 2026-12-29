/** The page's color-scheme: the root's CSS one, or else the meta tag's, which the computed value does not show. */
export const rootColorSchemeOf = () => {
  const computed = getComputedStyle(document.documentElement).colorScheme
  if (computed !== 'normal') return computed
  const meta = document.querySelector('meta[name="color-scheme" i]')
  return meta?.content.trim().toLowerCase() || computed
}
