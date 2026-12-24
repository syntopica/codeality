/**
 * The recorded ancestors whose overflow applies to an absolutely positioned
 * element, nearest first: its containing block and what is above it. A box
 * between the two does not clip it, and an absolute ancestor in the chain is
 * again clipped only from its own containing block up.
 */
export const clippingAncestorIds = (element, ids) => {
  const found = []
  let box = element.offsetParent
  while (box && box !== document.body) {
    if (ids.has(box)) found.push(ids.get(box))
    const { position } = getComputedStyle(box)
    if (position === 'fixed') break
    box = position === 'absolute' ? box.offsetParent : box.parentElement
  }
  return found
}
