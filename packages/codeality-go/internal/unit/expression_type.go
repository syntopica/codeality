package unit

import (
	"go/ast"
	"go/token"

	"github.com/syntopica/codeality/packages/codeality-go/internal/syntax"
)

// expressionType recognises the expressions that state their type: a
// conversion or constructor-like call T(x), a composite literal T{}, the name
// of a value of the file, and an operation on one of them.
func expressionType(expr ast.Expr, names scope) string {
	switch typed := expr.(type) {
	case *ast.Ident:
		return names.values[typed.Name]
	case *ast.CallExpr:
		return syntax.TypeName(typed.Fun)
	case *ast.CompositeLit:
		return syntax.TypeName(typed.Type)
	case *ast.ParenExpr:
		return expressionType(typed.X, names)
	case *ast.UnaryExpr:
		return expressionType(typed.X, names)
	case *ast.BinaryExpr:
		return operationType(typed, names)
	default:
		return ""
	}
}

// operationType names the type of a binary operation. A shift has the type of
// its left operand, a comparison is a plain boolean, and the operands of any
// other operation share one type, which either of them may state.
func operationType(operation *ast.BinaryExpr, names scope) string {
	switch {
	case operation.Op.Precedence() == token.EQL.Precedence(): // every comparison
		return ""
	case operation.Op == token.SHL || operation.Op == token.SHR:
		return expressionType(operation.X, names)
	default:
		if left := expressionType(operation.X, names); names.types[left] {
			return left
		}

		return expressionType(operation.Y, names)
	}
}
