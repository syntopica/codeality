/**
 * A token's text as `host` paints it. A custom property keeps `light-dark()`
 * unresolved, and only an element in the page has a colour scheme to pick by.
 */
export const usedColorOf = (value, host) => {
  if (!value.includes('light-dark(') || !CSS.supports('color', value))
    return value
  const sample = document.createElement('span')
  sample.style.display = 'none'
  sample.style.color = value
  host.append(sample)
  const { color } = getComputedStyle(sample)
  sample.remove()
  return color
}
