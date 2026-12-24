package source

import "go/build/constraint"

// ignoreTag is the build tag that, by convention, nobody ever sets. A file
// that requires it is a script run by name, such as a generator.
const ignoreTag = "ignore"

// neverBuilt reports whether no build includes a file with this constraint.
// Every tag but ignoreTag may be set or not.
func neverBuilt(expr constraint.Expr) bool {
	return expr != nil && !canBe(expr, true)
}

// canBe reports whether expr has the given value under some set of tags.
func canBe(expr constraint.Expr, value bool) bool {
	switch typed := expr.(type) {
	case *constraint.TagExpr:
		return typed.Tag != ignoreTag || !value
	case *constraint.NotExpr:
		return canBe(typed.X, !value)
	case *constraint.AndExpr:
		return canPairBe(typed.X, typed.Y, value, value)
	case *constraint.OrExpr:
		return canPairBe(typed.X, typed.Y, value, !value)
	default:
		return true
	}
}

// canPairBe reports whether x and y can both have the given value or, when
// both is false, whether at least one of them can.
func canPairBe(x, y constraint.Expr, value, both bool) bool {
	if both {
		return canBe(x, value) && canBe(y, value)
	}

	return canBe(x, value) || canBe(y, value)
}
