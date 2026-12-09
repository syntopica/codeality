/** Passive disclosure controls only. Never activate a submit, reset, link or popup. */
export const DISCLOSURE_BUTTONS =
  ':is(button[type="button"], button:not([type]):not([form]):not(form *), div[role="button"], span[role="button"]):is(:not([role]), [role="button"])[aria-controls]:not([aria-haspopup]:not([aria-haspopup="false"])):not(:disabled):not(a[href] *, [inert], [inert] *, [aria-hidden="true"], [aria-hidden="true"] *, [aria-disabled="true"], [aria-disabled="true"] *)'
