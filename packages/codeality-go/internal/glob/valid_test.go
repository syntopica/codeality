package glob_test

import (
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/glob"
)

func TestValid(t *testing.T) {
	t.Parallel()

	for pattern, want := range map[string]bool{
		"**/*.sql":         true,
		"lib/[a-z]?/x.go":  true,
		`lib/\[x\]/*.go`:   true,
		"example.com/m/**": true,
		"lib/[":            false,
		"*[":               false,
		"ab[c":             false,
		"[]":               false,
		"**/[a-]/x.go":     false,
		"[a/b]":            false,
		`lib\`:             false,
	} {
		if got := glob.Valid(pattern); got != want {
			t.Errorf("Valid(%q) = %v, want %v", pattern, got, want)
		}
	}
}
