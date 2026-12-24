package source

import (
	"errors"
	"io/fs"
	"strings"
)

// ModulePath reads the module path from the go.mod at the root of fsys.
func ModulePath(fsys fs.FS) (string, error) {
	raw, err := fs.ReadFile(fsys, "go.mod")
	if err != nil {
		return "", errors.Join(ErrNoModule, err)
	}

	// The directive takes one line, or a block with the path on its own line.
	inBlock := false

	for line := range strings.Lines(string(raw)) {
		line, _, _ = strings.Cut(line, "//")
		words := strings.Fields(strings.ReplaceAll(line, "(", " ( "))

		switch {
		case len(words) == 0:
		case inBlock:
			return declaredPath(words)
		case words[0] == "module" && len(words) == 2 && words[1] == "(":
			inBlock = true
		case words[0] == "module":
			return declaredPath(words[1:])
		}
	}

	return "", ErrNoModule
}

// declaredPath returns the module path in the words of a module directive.
func declaredPath(words []string) (string, error) {
	if len(words) != 1 {
		return "", ErrNoModule
	}

	name := strings.Trim(words[0], "\"`")
	if name == "" || name == ")" {
		return "", ErrNoModule
	}

	return name, nil
}
