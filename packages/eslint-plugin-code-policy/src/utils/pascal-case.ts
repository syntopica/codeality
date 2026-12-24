// `billing-form` -> `BillingForm`, `[slug]` -> `Slug`. Capitals inside a word
// are kept, so a name that is PascalCase already comes back unchanged.
export function pascalCase(name: string): string {
  return name
    .split(/[^a-z0-9]+/i)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
}
