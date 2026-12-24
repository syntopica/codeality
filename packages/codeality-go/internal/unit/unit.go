package unit

import (
	"go/ast"
	"go/token"
	"slices"

	"github.com/syntopica/codeality/packages/codeality-go/internal/naming"
)

// Unit is one top-level declaration together with everything that belongs
// to it in the same file.
type Unit struct {
	// Names holds the declared name; a value unit lists every name of its
	// declaration.
	Names []string
	Kind  Kind
	Pos   token.Pos
}

// Name returns the first declared name.
func (u Unit) Name() string {
	return u.Names[0]
}

// Exported reports whether any declared name is visible outside the package.
func (u Unit) Exported() bool {
	return slices.ContainsFunc(u.Names, ast.IsExported)
}

// FileStems lists the stems a file about this unit can have, the one to
// propose first.
func (u Unit) FileStems() []string {
	var stems []string

	for _, name := range u.Names {
		spelled := naming.FileStems(name)

		// doc.go holds the package comment, so a unit of that name needs
		// another word. "doc_linux" is still a variant of "doc".
		if spelled[0] == "doc" {
			spelled = slices.Insert(spelled, 0, "doc_"+string(u.Kind))
		}

		stems = append(stems, spelled...)
	}

	return stems
}
