package scaffold

import (
	"os"
	"path"
)

// shadowingLintConfig returns the name of the configuration golangci-lint
// reads in place of the .golangci.yml at name, and whether there is one. The
// names are in the order the linter tries them; .golangci.yml comes last, so
// any of them wins over it.
func shadowingLintConfig(root *os.Root, name string) (string, bool) {
	for _, other := range []string{".golangci.json", ".golangci.toml", ".golangci.yaml"} {
		if _, err := root.Stat(path.Join(path.Dir(name), other)); err == nil {
			return other, true
		}
	}

	return "", false
}
