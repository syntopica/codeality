package cli_test

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/baseline"
	"github.com/syntopica/codeality/packages/codeality-go/internal/exitcode"
	"github.com/syntopica/codeality/packages/codeality-go/internal/stage"
	"github.com/syntopica/codeality/packages/codeality-go/internal/stagetest"
)

// Debt recorded in the baseline stops failing the gate; debt that arrives
// after it still does.
func TestBaselineForgivesOnlyRecordedDebt(t *testing.T) {
	t.Parallel()

	dir := module(t, map[string]string{"two.go": two})
	indebted := &stagetest.Tools{
		Report: clone,
		Runs:   map[string]stage.ToolRun{"golangci-lint run": {ExitCode: 1, Stdout: []byte(lintIssue)}},
	}

	for _, step := range []struct {
		args   []string
		code   exitcode.Code
		stdout string
	}{
		{args: []string{"gate"}, code: exitcode.Findings, stdout: "gate: findings"},
		{args: []string{"baseline", "create"}, code: exitcode.Clean, stdout: "lint       1 recorded"},
		{args: []string{"baseline", "create"}, code: exitcode.Config},
		{args: []string{"baseline", "check"}, code: exitcode.Clean, stdout: "0 new, 1 known, 0 resolved"},
		{args: []string{"gate"}, code: exitcode.Clean, stdout: "gate: passed"},
		{args: []string{"check"}, code: exitcode.Findings, stdout: "BGO001"},
		{args: []string{"baseline", "update"}, code: exitcode.Clean, stdout: "duplicates 1 recorded"},
	} {
		code, stdout, stderr := run(t, dir, indebted, step.args...)
		if code != step.code || !strings.Contains(stdout, step.stdout) {
			t.Fatalf("%v = exit %d\nstdout: %s\nstderr: %s", step.args, code, stdout, stderr)
		}
	}

	worse := &stagetest.Tools{Report: clone, Runs: map[string]stage.ToolRun{"golangci-lint run": {
		ExitCode: 1, Stdout: []byte(strings.Replace(lintIssue, "call()", "other()", 1)),
	}}}

	code, stdout, _ := run(t, dir, worse, "baseline", "check")
	if code != exitcode.Findings || !strings.Contains(stdout, "1 new, 0 known, 1 resolved") {
		t.Errorf("new debt: exit %d\n%s", code, stdout)
	}
}

// golangci-lint reports nothing but the compile error of a module that has
// one, so recording it would drop the debt already recorded.
func TestBaselineRecordsNothingWhileTheModuleDoesNotCompile(t *testing.T) {
	t.Parallel()

	const typeError = `{"Issues":[{"FromLinter":"typecheck","Text":"cannot use","Pos":{"Filename":"%s","Line":4,"Column":2}}]}`

	indebted := only("golangci-lint run", &stage.ToolRun{ExitCode: 1, Stdout: []byte(lintIssue)})

	for _, test := range []struct {
		name, content string
		tools         *stagetest.Tools
	}{
		{"api.go", "package fixture\n", only("golangci-lint run", &stage.ToolRun{ExitCode: 1, Stdout: fmt.Appendf(nil, typeError, "api.go")})},
		// The configuration excludes it, and its error still hides the rest.
		{"third.go", "package fixture\n", only("golangci-lint run", &stage.ToolRun{ExitCode: 1, Stdout: fmt.Appendf(nil, typeError, "third.go")})},
		{"cut.go", "package fixture\n\nfunc (\n", indebted},
	} {
		dir := module(t, map[string]string{"codeality-go.yaml": "exclude: ['third.go']\n"})

		if code, _, stderr := run(t, dir, indebted, "baseline", "create"); code != exitcode.Clean {
			t.Fatalf("%s: create = exit %d: %s", test.name, code, stderr)
		}

		before := readBaseline(t, dir)

		if err := os.WriteFile(filepath.Join(dir, test.name), []byte(test.content), 0o600); err != nil {
			t.Fatal(err)
		}

		if code, _, stderr := run(t, dir, test.tools, "baseline", "update"); code != exitcode.Findings || !strings.Contains(stderr, test.name) {
			t.Errorf("%s: update = exit %d: %s", test.name, code, stderr)
		}

		if after := readBaseline(t, dir); after != before {
			t.Errorf("%s: the baseline changed to %s", test.name, after)
		}

		if code, stdout, _ := run(t, dir, test.tools, "baseline", "check"); code != exitcode.Findings || !strings.Contains(stdout, test.name) {
			t.Errorf("%s: check = exit %d\n%s", test.name, code, stdout)
		}
	}
}

func readBaseline(t *testing.T, dir string) string {
	t.Helper()

	raw, err := os.ReadFile(filepath.Join(dir, baseline.FileName))
	if err != nil {
		t.Fatal(err)
	}

	return string(raw)
}

func TestBaselineRecordsNothingWhenAToolIsMissing(t *testing.T) {
	t.Parallel()

	dir := module(t, nil)

	code, _, _ := run(t, dir, only("npx", &stage.ToolRun{Missing: true}), "baseline", "create")
	if code != exitcode.Infrastructure {
		t.Errorf("exit %d", code)
	}

	if code, _, _ = run(t, dir, &stagetest.Tools{}, "baseline", "check"); code != exitcode.Config {
		t.Errorf("a baseline was written: check exits %d", code)
	}
}

// Whatever stops an update, the debt recorded before it is still there.
func TestBaselineUpdateKeepsTheFileItCannotReplace(t *testing.T) {
	t.Parallel()

	indebted := only("golangci-lint run", &stage.ToolRun{ExitCode: 1, Stdout: []byte(lintIssue)})
	dir := module(t, map[string]string{"two.go": two})

	if code, _, stderr := run(t, dir, indebted, "baseline", "create"); code != exitcode.Clean {
		t.Fatalf("create = exit %d: %s", code, stderr)
	}

	recorded := readBaseline(t, dir)

	for _, test := range []struct {
		name, content string
		tools         *stagetest.Tools
		code          exitcode.Code
	}{
		{"lint killed", recorded, only("golangci-lint run", &stage.ToolRun{ExitCode: -1, Stdout: []byte(`{"Issues":[]}`)}), exitcode.Infrastructure},
		{"lint cut short", recorded, only("golangci-lint run", &stage.ToolRun{Stdout: []byte(`{"Issues":[`)}), exitcode.Infrastructure},
		{"jscpd cut short", recorded, &stagetest.Tools{Report: "{"}, exitcode.Infrastructure},
		{"merge conflict", "<<<<<<< ours\n" + recorded, indebted, exitcode.Config},
		{"empty file", "", indebted, exitcode.Config},
		{"newer layout", strings.Replace(recorded, `"schemaVersion": 1`, `"schemaVersion": 2`, 1), indebted, exitcode.Config},
	} {
		if err := os.WriteFile(filepath.Join(dir, baseline.FileName), []byte(test.content), 0o600); err != nil {
			t.Fatal(err)
		}

		for _, action := range []string{"update", "check"} {
			if code, stdout, stderr := run(t, dir, test.tools, "baseline", action); code != test.code {
				t.Errorf("%s: %s = exit %d\n%s%s", test.name, action, code, stdout, stderr)
			}
		}

		if left := readBaseline(t, dir); left != test.content {
			t.Errorf("%s: the baseline is now %q", test.name, left)
		}
	}
}

func TestBaselineUpdateDropsWhatIsPaid(t *testing.T) {
	t.Parallel()

	dir := module(t, map[string]string{"two.go": two})
	indebted := only("golangci-lint run", &stage.ToolRun{ExitCode: 1, Stdout: []byte(lintIssue)})

	for _, step := range []struct {
		tools  *stagetest.Tools
		action string
		code   exitcode.Code
		stdout string
	}{
		{indebted, "create", exitcode.Clean, "lint       1 recorded"},
		{&stagetest.Tools{}, "check", exitcode.Clean, "0 new, 0 known, 1 resolved"},
		{&stagetest.Tools{}, "update", exitcode.Clean, "lint       0 recorded"},
		{indebted, "check", exitcode.Findings, "greet.go:4:2: errcheck"},
	} {
		if code, stdout, stderr := run(t, dir, step.tools, "baseline", step.action); code != step.code || !strings.Contains(stdout, step.stdout) {
			t.Fatalf("%s = exit %d\n%s%s", step.action, code, stdout, stderr)
		}
	}
}
