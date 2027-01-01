/** Browser expression for replacing a numeric token while retaining the surrounding currency and local separators. */
export const WRITE_AMOUNT_SCRIPT = `node => {
  const sign = value.startsWith('-') ? '-' : ''
  const original = node.data.replace(/[-+\\u2212]/g, '')
  node.data = sign + original.replace(/\\d(?:[\\d.,' \\u00a0\\u202f]*\\d)?/, number => {
    const group = number.match(/(\\D)\\d{3}(?!\\d)/)?.[1]
    const decimal = number.match(/([.,])\\d{1,2}$/)?.[1] ?? (group === '.' ? ',' : '.')
    return value.slice(sign.length).replace(/[.,]/g, c =>
      c === '.' ? decimal : group ?? (decimal === ',' ? '.' : ','))
  })
  return node.data.trim()
}`
