/**
 * A button that only dismisses, by its whole name: "Close tickets" acts, while
 * "× Close", "No, keep it", "Cancel (Esc)" and "Clear (3)" do not.
 */
export const DISMISS_NAME =
  /^\s*no,|^\s*(?:[×✕✖x]|(?:[×✕✖]\s*)?(?:(?:cancel|close|clear|deselect|dismiss)(?:\s+(?:all|selection|dialog|panel|changes|filters?))?|(?:go )?back|no(?: thanks)?|not now|(?:cancelar|limpiar)(?:\s+(?:selecci[oó]n|cambios|filtros?))?|cerrar|volver))(?:\s*\((?:esc|\d+)\))?\s*$/i
