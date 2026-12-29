/**
 * Run on the password field: the fields of its form, by type and name. A string
 * because this package is type checked without the DOM library.
 */
export const SIGN_IN_FORM_SCRIPT = `(input) => [
  ...(input.closest('form') ?? document.body).querySelectorAll('input, select, textarea'),
].map((field) => (field.getAttribute('type') ?? field.localName) + ':' + (field.getAttribute('name') ?? ''))`
