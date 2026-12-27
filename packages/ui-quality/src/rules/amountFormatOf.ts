/** Where a text that is wholly an amount puts its currency, or null for any other text. */
export const amountFormatOf = (text: string): string | null => {
  const unit = '(?:[€$£¥]|EUR|USD|GBP|CHF|JPY|MXN|ARS|COP|CLP|BRL|CAD|AUD)'
  const amount = '\\d[\\d.,\\s]*[kKmM]?'
  if (new RegExp(`^[-+−]?${unit}\\s?[-+−]?${amount}$`).test(text.trim()))
    return 'currency first'
  if (new RegExp(`^[-+−]?${amount}\\s?${unit}$`).test(text.trim()))
    return 'currency last'
  return null
}
