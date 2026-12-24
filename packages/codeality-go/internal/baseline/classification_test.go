package baseline_test

import (
	"slices"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/baseline"
)

func TestClassifyIsAMultiset(t *testing.T) {
	t.Parallel()

	section := map[string]int{"a": 2, "gone": 1}
	got := baseline.Classify(section, []baseline.Entry{
		{Fingerprint: "a"}, {Fingerprint: "b"}, {Fingerprint: "a"}, {Fingerprint: "a"},
	})

	want := []baseline.State{baseline.StateKnown, baseline.StateNew, baseline.StateKnown, baseline.StateNew}
	if !slices.Equal(got.States, want) || got.New != 2 || got.Known != 2 || got.Resolved != 1 {
		t.Errorf("Classify = %+v", got)
	}

	if section["a"] != 2 {
		t.Error("Classify changed the recorded section")
	}
}

func TestClassifyNeverKnowsCodeThatDoesNotCompile(t *testing.T) {
	t.Parallel()

	for _, code := range []string{"typecheck", "BGO000"} {
		got := baseline.Classify(map[string]int{"a": 1}, []baseline.Entry{{Code: code, Fingerprint: "a"}})
		if got.New != 1 || got.Known != 0 || got.States[0] != baseline.StateNew {
			t.Errorf("Classify of a recorded %s = %+v, want it new", code, got)
		}
	}
}

func TestClassifyUsesUpTheEntryAnAliasMatches(t *testing.T) {
	t.Parallel()

	aliased := baseline.Entry{Fingerprint: "now", Aliases: []string{"never", "before"}}

	for _, test := range []struct {
		section              map[string]int
		new, known, resolved int
	}{
		{map[string]int{"before": 2}, 0, 2, 0},
		{map[string]int{"before": 1}, 1, 1, 0},
		{map[string]int{"now": 1, "before": 1}, 0, 2, 0},
		{map[string]int{"now": 2, "before": 1}, 0, 2, 1},
	} {
		got := baseline.Classify(test.section, []baseline.Entry{aliased, aliased})
		if got.New != test.new || got.Known != test.known || got.Resolved != test.resolved {
			t.Errorf("Classify against %v = %+v", test.section, got)
		}
	}
}
