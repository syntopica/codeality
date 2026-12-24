package unit_test

import (
	"go/parser"
	"go/token"
	"slices"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/unit"
)

func extract(t *testing.T, source string) unit.Extraction {
	t.Helper()

	file, err := parser.ParseFile(token.NewFileSet(), "p.go", "package p\n\n"+source, parser.SkipObjectResolution)
	if err != nil {
		t.Fatal(err)
	}

	return unit.Extract(file)
}

func TestExtractFoldsIntoType(t *testing.T) {
	t.Parallel()

	found := extract(t, `
import "fmt"

type State int

const (
	Pending State = iota
	Leased
	Done
)

var fallback = State(0)

var zero = &State{}

var _ fmt.Stringer = State(0)

func NewState(raw string) (State, error) { return Pending, nil }

func ParseState(raw string) *State { return nil }

func (s State) String() string { return "" }

func (s *State) set(next State) { *s = next }
`)

	if len(found.Units) != 1 || len(found.Orphans) != 0 {
		t.Fatalf("got %d units and %d orphans, want one type unit: %+v", len(found.Units), len(found.Orphans), found)
	}

	got := found.Units[0]
	if got.Name() != "State" || got.Kind != unit.KindType || !got.Exported() {
		t.Errorf("unit = %+v", got)
	}
}

func TestExtractSeparateUnits(t *testing.T) {
	t.Parallel()

	found := extract(t, `
type (
	Lease struct{}
	fence string
)

const (
	limit   = 3
	Timeout = 5
)

var ErrStale error

func CompleteAttempt() error { return nil }

func checkFence() {}

func (q *Queue) Len() int { return 0 }
`)

	type summary struct {
		name     string
		kind     unit.Kind
		exported bool
	}

	want := []summary{
		{"Lease", unit.KindType, true},
		{"fence", unit.KindType, false},
		{"limit", unit.KindValue, true},
		{"ErrStale", unit.KindValue, true},
		{"CompleteAttempt", unit.KindFunction, true},
		{"checkFence", unit.KindFunction, false},
	}

	got := make([]summary, 0, len(found.Units))
	for _, item := range found.Units {
		got = append(got, summary{item.Name(), item.Kind, item.Exported()})
	}

	if !slices.Equal(got, want) {
		t.Errorf("units = %+v, want %+v", got, want)
	}

	if len(found.Orphans) != 1 || found.Orphans[0].Receiver != "Queue" || found.Orphans[0].Method != "Len" {
		t.Errorf("orphans = %+v", found.Orphans)
	}
}

func TestExtractIotaBlockOfForeignType(t *testing.T) {
	t.Parallel()

	found := extract(t, "const (\n\tA Other = iota\n\tB\n)\n")

	if len(found.Units) != 1 || !slices.Equal(found.Units[0].Names, []string{"A", "B"}) {
		t.Errorf("units = %+v, want one value unit A, B", found.Units)
	}
}

func TestExtractOperationOnTypedValue(t *testing.T) {
	t.Parallel()

	cases := map[string]struct {
		expression string
		owned      bool
	}{
		"shifted":             {"Flag(1) << iota", true},
		"shifted in brackets": {"(Flag(1)) << (iota + 1)", true},
		"typed left operand":  {"Flag(1) | 2", true},
		"typed right operand": {"1 + -Flag(2)", true},
		"call beside it":      {"mask(1) &^ Flag(2)", true},
		"typed shift count":   {"1 << Flag(2)", false},
		"comparison":          {"Flag(1) == 2", false},
		"negated comparison":  {"!(Flag(1) < 2)", false},
		"foreign type":        {"Other(1) << iota", false},
	}

	for name, test := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			found := extract(t, "type Flag uint8\n\nvar FlagRead = "+test.expression+"\n")
			if owned := len(found.Units) == 1; owned != test.owned {
				t.Errorf("FlagRead = %s owned by Flag: %v, want %v", test.expression, owned, test.owned)
			}
		})
	}
}

func TestExtractValueBuiltFromTypedValues(t *testing.T) {
	t.Parallel()

	const flags = "type Flag uint8\n\nconst (\n\tRead Flag = 1 << iota\n\tWrite\n)\n\nconst limit = 3\n\n"

	cases := map[string]struct {
		declaration string
		free        []string
	}{
		"combined":           {"const All = Read | Write", nil},
		"renamed":            {"var fallback = Write", nil},
		"declared before":    {"const Both = Late\n\nconst Late = Middle\n\nconst Middle = ^Read", nil},
		"compared":           {"const same = Read == Write", []string{"same"}},
		"converted":          {"const raw = uint8(Read)", []string{"raw"}},
		"untyped":            {"const more = limit + 1", []string{"more"}},
		"shift by a flag":    {"const wide = 1 << Read", []string{"wide"}},
		"from another file":  {"const other = Foreign | 1", []string{"other"}},
		"built from itself":  {"const loop = loop", []string{"loop"}},
		"mixed with a plain": {"const (\n\tAll = Read | Write\n\tmaximum = limit\n)", []string{"All", "maximum"}},
	}

	for name, test := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			var free []string

			for _, found := range extract(t, flags+test.declaration+"\n").Units {
				if found.Kind == unit.KindValue && found.Name() != "limit" {
					free = append(free, found.Names...)
				}
			}

			if !slices.Equal(free, test.free) {
				t.Errorf("free values of %q = %q, want %q", test.declaration, free, test.free)
			}
		})
	}
}
