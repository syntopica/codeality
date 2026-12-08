// A control the page cannot reach: `inert`, no pointer events, or hidden from
// assistive technology while a modal is open (the modal's background).
export const isInertTarget = (element, style, modalOpen) =>
  element.closest('[inert]') !== null ||
  style.pointerEvents === 'none' ||
  (modalOpen && element.closest('[aria-hidden="true"]') !== null)
