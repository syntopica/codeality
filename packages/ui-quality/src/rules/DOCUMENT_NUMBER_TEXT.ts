/**
 * A document number: digits, alone or in parts joined by separators, each part
 * with an optional upper-case series: "INV-2026-000123", "F2026/0012",
 * "#10482", "FAC 2026/12". Lower-case letters make it a word, not a number.
 */
export const DOCUMENT_NUMBER_TEXT =
  /^(?:#?(?:[A-Z]{1,5}[-/.#]?)?\d+(?:[-/._][A-Z]{0,5}\d+)*|[A-Z]{1,5}\s\d+(?:[-/]\d+)+)$/
