package baseline

import "slices"

// Recordable reports whether a finding with this code can be recorded debt.
// Code that does not compile cannot: golangci-lint then reports nothing else,
// so the entry would stand in for findings nobody saw.
func Recordable(code string) bool {
	return !slices.Contains([]string{"typecheck", "BGO000"}, code)
}
