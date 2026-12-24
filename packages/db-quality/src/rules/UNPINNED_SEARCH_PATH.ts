/** An option that gives a function the search_path of its caller back. */
export const UNPINNED_SEARCH_PATH =
  /\b(?:reset (?:all\b|"?search_path\b)|set "?search_path"? ?(?:=|to) ?default\b)/
