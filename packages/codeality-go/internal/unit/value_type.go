package unit

import (
	"go/ast"

	"github.com/syntopica/codeality/packages/codeality-go/internal/syntax"
)

// valueType names the type a value spec is declared with. A constant with
// neither type nor value repeats the previous spec, as iota blocks do.
func valueType(value *ast.ValueSpec, inherited string, names scope) string {
	if value.Type != nil {
		return syntax.TypeName(value.Type)
	}

	if len(value.Values) == 0 {
		return inherited
	}

	return expressionType(value.Values[0], names)
}
