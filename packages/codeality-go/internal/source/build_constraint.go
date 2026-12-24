package source

import (
	"go/build/constraint"
	"go/scanner"
	"go/token"
)

// buildConstraint returns the expression of the //go:build line above the
// package clause of src, or nil when there is none. It reads the comments
// itself because the parser drops them when the package clause is broken.
func buildConstraint(src []byte) constraint.Expr {
	file := token.NewFileSet().AddFile("", -1, len(src))

	var lexer scanner.Scanner

	lexer.Init(file, src, nil, scanner.ScanComments)

	for {
		_, tok, literal := lexer.Scan()
		if tok != token.COMMENT {
			return nil
		}

		if !constraint.IsGoBuild(literal) {
			continue
		}

		expr, err := constraint.Parse(literal)
		if err != nil {
			return nil
		}

		return expr
	}
}
