import { isShownInk } from './isShownInk.js'

// Whether an open shadow root at or under `root` shows anything. The probe
// does not walk shadow trees, so a region drawn by web components alone would
// otherwise read as empty. A closed root cannot be read.
export const paintsInShadow = (root) =>
  [root, ...root.querySelectorAll('*')].some(
    ({ shadowRoot }) =>
      Boolean(shadowRoot) &&
      ([...shadowRoot.querySelectorAll('*')].some(isShownInk) ||
        paintsInShadow(shadowRoot)),
  )
