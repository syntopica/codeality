package source

import (
	"io/fs"
	"path"
)

// InNestedModule reports whether the file at name belongs to a module below
// the root of fsys: a directory between the two holds a go.mod.
func InNestedModule(fsys fs.FS, name string) bool {
	for dir := path.Dir(name); dir != "." && dir != "/"; dir = path.Dir(dir) {
		if _, err := fs.Stat(fsys, path.Join(dir, "go.mod")); err == nil {
			return true
		}
	}

	return false
}
