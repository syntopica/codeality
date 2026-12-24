/** An open dialog or drawer, native or by its ARIA role; an alert dialog asks for an answer and is left out. */
export const OPEN_DIALOG =
  ':is(dialog[open], [role="dialog"], [aria-modal="true"]):not([role="alertdialog"])'
