package unit

import (
	"go/ast"
	"go/token"

	"github.com/syntopica/codeality/packages/codeality-go/internal/syntax"
)

// expressionType recognises the expressions that state their type: a
// conversion or constructor-like call T(x), a composite literal T{}, and an
// operation on one of them. The types of the file settle which operand of an
// operation states it.
func expressionType(expr ast.Expr, types map[string]bool) string {
	switch typed := expr.(type) {
	case *ast.CallExpr:
		return syntax.TypeName(typed.Fun)
	case *ast.CompositeLit:
		return syntax.TypeName(typed.Type)
	case *ast.ParenExpr:
		return expressionType(typed.X, types)
	case *ast.UnaryExpr:
		return expressionType(typed.X, types)
	case *ast.BinaryExpr:
		return operationType(typed, types)
	default:
		return ""
	}
}

// operationType names the type of a binary operation. A shift has the type of
// its left operand, a comparison is a plain boolean, and the operands of any
// other operation share one type, which either of them may state.
func operationType(operation *ast.BinaryExpr, types map[string]bool) string {
	switch {
	case operation.Op.Precedence() == token.EQL.Precedence(): // every comparison
		return ""
	case operation.Op == token.SHL || operation.Op == token.SHR:
		return expressionType(operation.X, types)
	default:
		if left := expressionType(operation.X, types); types[left] {
			return left
		}

		return expressionType(operation.Y, types)
	}
}
