// Injected rather than read inside the exception loader so the whole
// conformance suite stays a pure function of its inputs, which is what makes
// it testable without freezing a clock.
export function todayIso() {
  return new Date().toISOString().slice(0, 10)
}
