/** One column of a foreign key; `parent` is null when the key names no column and means the parent's primary key. */
export type ForeignKeyColumnRow = { child: string; parent: string | null }
