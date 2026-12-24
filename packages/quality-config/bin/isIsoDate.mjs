/**
 * Whether a value is a calendar date written `YYYY-MM-DD`: the only form in
 * which comparing two dates as strings orders them correctly.
 */
export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}
