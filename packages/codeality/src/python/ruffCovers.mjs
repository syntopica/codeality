/**
 * Whether a Ruff selector covers a rule code or a narrower selector. A
 * linter's prefix covers its own numbers only: `D` covers `D107`, not
 * `DTZ005`. `PL` is the one prefix whose groups (`PLC`, `PLR`) are letters.
 */
export function ruffCovers(selector, code) {
  if (selector === 'ALL') return true
  if (!code.startsWith(selector)) return false
  const rest = code.slice(selector.length)
  return rest === '' || /^\d/.test(rest) || selector === 'PL'
}
