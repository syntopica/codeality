package scaffold_test

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestPlanReportsAShadowingLintConfig(t *testing.T) {
	t.Parallel()

	for _, other := range []string{".golangci.yaml", ".golangci.toml", ".golangci.json"} {
		t.Run(other, func(t *testing.T) {
			t.Parallel()

			_, module := repository(t, "svc")
			write(t, filepath.Join(module, other), "{}")

			planned := plan(t, module, false)
			if planned.Conflicts() != 1 || !strings.Contains(planned.Files[1].Detail, other) {
				t.Fatalf("plan = %+v", planned.Files)
			}

			// Not even --force writes a file the linter would not read.
			apply(t, planned, true)

			if _, err := os.Stat(filepath.Join(module, ".golangci.yml")); !os.IsNotExist(err) {
				t.Errorf(".golangci.yml was written beside %s: %v", other, err)
			}
		})
	}
}

// A current .golangci.yml is no use beside a file that is read before it, but
// one that belongs to a directory above does not get in its way.
func TestPlanShadowingLintConfigIsTheOneBeside(t *testing.T) {
	t.Parallel()

	root, module := repository(t, "svc")
	apply(t, plan(t, module, false), false)
	write(t, filepath.Join(root, ".golangci.yaml"), "{}")

	if got := plan(t, module, false); got.Conflicts() != 0 {
		t.Errorf("a configuration above the module is a conflict: %s", dispositions(got))
	}

	write(t, filepath.Join(module, ".golangci.json"), "{}")

	if got := plan(t, module, false); got.Conflicts() != 1 {
		t.Errorf("a shadowed .golangci.yml is reported as current: %s", dispositions(got))
	}
}
