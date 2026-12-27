// The names an icon set leaves on its svg: the class, the data attribute that
// says which icon it is and the sprite symbol it draws.
export const svgNameOf = (element) => {
  if (element.tagName.toLowerCase() !== 'svg') return ''
  const use = element.querySelector('use')
  return [
    element.getAttribute('class'),
    element.getAttribute('data-icon'),
    element.getAttribute('data-lucide'),
    element.getAttribute('data-testid'),
    use?.getAttribute('href') ?? use?.getAttribute('xlink:href'),
  ]
    .filter(Boolean)
    .join(' ')
}
