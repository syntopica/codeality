/** What one statement makes the search_path, and whether only until its transaction ends. */
export type SearchPathSetting = { schemas: string[]; local: boolean }
