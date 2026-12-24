/**
 * Whether a cell can only be read with "," as the decimal mark: "12,5",
 * "1.234,50" or "0,125". "1,234" fits both readings, so the rest of its column
 * decides.
 */
export const hasDecimalComma = (text: string): boolean =>
  /^[^,]*,(?!\d{3}(?!\d))\d[^,.]*$/.test(text) || /^\D*0,\d+\D*$/.test(text)
