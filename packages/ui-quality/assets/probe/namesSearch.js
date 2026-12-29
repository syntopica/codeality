const SEARCH_WORD = /^\s*(search|filter|buscar|filtrar)\b/i

/** Whether a field's placeholder or aria-label opens with a search or filter word. */
export const namesSearch = (element) =>
  ['placeholder', 'aria-label'].some((name) =>
    SEARCH_WORD.test(element.getAttribute(name) ?? ''),
  )
