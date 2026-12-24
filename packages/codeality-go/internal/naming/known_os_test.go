package naming

import (
	"go/ast"
	"go/build"
	"go/parser"
	"go/token"
	"path/filepath"
	"slices"
	"strconv"
	"testing"
)

// A value missing here is a file that Go leaves out of the build without a
// word, so both lists are held to the source of the go command.
func TestKnownPlatformsAreThoseOfTheGoCommand(t *testing.T) {
	t.Parallel()

	name := filepath.Join(build.Default.GOROOT, "src", "internal", "syslist", "syslist.go")

	file, err := parser.ParseFile(token.NewFileSet(), name, nil, parser.SkipObjectResolution)
	if err != nil {
		t.Fatal(err)
	}

	for list, known := range map[string][]string{"KnownOS": knownOS(), "KnownArch": knownArch()} {
		if want := keysOf(t, file, list); !slices.Equal(known, want) {
			t.Errorf("%s = %q\nwant %q", list, known, want)
		}
	}
}

// keysOf returns the sorted keys of the map literal that file declares as name.
func keysOf(t *testing.T, file *ast.File, name string) []string {
	t.Helper()

	var keys []string

	ast.Inspect(file, func(node ast.Node) bool {
		spec, ok := node.(*ast.ValueSpec)
		if !ok || spec.Names[0].Name != name {
			return true
		}

		ast.Inspect(spec, func(inner ast.Node) bool {
			if literal, isLiteral := inner.(*ast.BasicLit); isLiteral {
				key, err := strconv.Unquote(literal.Value)
				if err != nil {
					t.Fatal(err)
				}

				keys = append(keys, key)
			}

			return true
		})

		return false
	})

	slices.Sort(keys)

	return keys
}
