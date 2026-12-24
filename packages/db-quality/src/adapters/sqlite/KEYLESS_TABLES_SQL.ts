// pragma_table_info knows the key; the CREATE text only mentions it, in a
// comment or a string as well. A virtual table cannot declare one.
/** The user tables without a primary key. */
export const KEYLESS_TABLES_SQL =
  "select m.name from sqlite_master m where m.type = 'table' and m.name not like 'sqlite_%' and m.sql not like 'create virtual table%' and not exists (select 1 from pragma_table_info(m.name) where pk > 0)"
