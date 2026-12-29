/** Whether `value` stands on its own in `text`, not inside a longer word or number. */
export const isSentIn = (text: string, value: string): boolean => {
  const parts = text.split(value)
  return parts
    .slice(1)
    .some(
      (after, index) =>
        !/[\w-]$/.test(parts[index] ?? '') && !/^[\w-]/.test(after),
    )
}
