package cli_test

import (
	"encoding/json"
	"fmt"
	"strings"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/exitcode"
	"github.com/syntopica/codeality/packages/codeality-go/internal/stage"
	"github.com/syntopica/codeality/packages/codeality-go/internal/stagetest"
)

const (
	modified  = "example.com/x v1.0.0: dir has been modified (/cache/example.com/x@v1.0.0)"
	lintIssue = `{"Issues":[{"FromLinter":"errcheck","Text":"unchecked error","SourceLines":["  call()"],` +
		`"Pos":{"Filename":"greet.go","Line":4,"Column":2}}]}`
	clone = `{"duplicates":[{"lines":12,"fragment":"a  b","firstFile":{"name":"b.go","startLoc":{"line":1,"column":1}},` +
		`"secondFile":{"name":"a.go","startLoc":{"line":5,"column":1}}}],"statistics":{"total":{"percentage":5,"sources":2}}}`
	halfCovered = "mode: atomic\n" +
		"example.com/fixture/greet.go:3.1,4.2 1 0\n" +
		"example.com/fixture/greet.go:5.1,6.2 1 1\n" +
		"example.com/fixture/cmd/tool/main.go:5.1,6.2 9 0\n"
)

// only is the fake tools with one command answering as given.
func only(command string, answer *stage.ToolRun) *stagetest.Tools {
	return &stagetest.Tools{Runs: map[string]stage.ToolRun{command: *answer}}
}

func TestGate(t *testing.T) {
	t.Parallel()

	dir := module(t, nil)

	for name, test := range map[string]struct {
		tools  *stagetest.Tools
		code   exitcode.Code
		stdout string
	}{
		"clean":       {tools: &stagetest.Tools{}, code: exitcode.Clean, stdout: "gate: passed"},
		"unformatted": {tools: only("golangci-lint fmt", &stage.ToolRun{ExitCode: 1, Stdout: []byte("--- a/greet.go\n+++ b/greet.go\n")}), code: exitcode.Findings, stdout: "greet.go:1:1: format"},
		"no linter":   {tools: only("golangci-lint", &stage.ToolRun{Missing: true}), code: exitcode.Infrastructure, stdout: "failed    "},
		"untidy":      {tools: only("go mod tidy", &stage.ToolRun{ExitCode: 1, Stdout: []byte("diff")}), code: exitcode.Findings, stdout: "mod-tidy"},
		"tidy broke":  {tools: only("go mod tidy", &stage.ToolRun{ExitCode: 1}), code: exitcode.Infrastructure, stdout: "failed    "},
		"unverified": {
			tools: only("go mod verify", &stage.ToolRun{ExitCode: 1, Stderr: []byte(modified + "\n")}),
			code:  exitcode.Findings, stdout: "mod-verify: " + modified,
		},
		"verify broke": {
			tools: only("go mod verify", &stage.ToolRun{ExitCode: 1, Stderr: []byte("example.com/x v1.0.0: missing ziphash: no such file")}),
			code:  exitcode.Infrastructure, stdout: "missing ziphash",
		},
		"lint issue":  {tools: only("golangci-lint run", &stage.ToolRun{ExitCode: 1, Stdout: []byte(lintIssue)}), code: exitcode.Findings, stdout: "greet.go:4:2: errcheck"},
		"lint broke":  {tools: only("golangci-lint run", &stage.ToolRun{ExitCode: 3, Stderr: []byte("bad config")}), code: exitcode.Infrastructure, stdout: "bad config"},
		"clones":      {tools: &stagetest.Tools{Report: clone}, code: exitcode.Findings, stdout: "12 lines duplicated with a.go:5"},
		"bad report":  {tools: &stagetest.Tools{Report: "{"}, code: exitcode.Infrastructure, stdout: "unreadable jscpd report"},
		"no npx":      {tools: only("npx", &stage.ToolRun{Missing: true}), code: exitcode.Infrastructure, stdout: "failed    "},
		"red test":    {tools: only("go test", &stage.ToolRun{ExitCode: 1, Stdout: []byte("--- FAIL: TestGreet")}), code: exitcode.Findings, stdout: "--- FAIL: TestGreet"},
		"no cgo":      {tools: only("go test", &stage.ToolRun{ExitCode: 2, Stderr: []byte("go: -race requires cgo")}), code: exitcode.Infrastructure, stdout: "failed    "},
		"uncovered":   {tools: &stagetest.Tools{Profile: halfCovered}, code: exitcode.Findings, stdout: "coverage 50.0% is under the floor of 80.0%"},
		"vulnerable":  {tools: only("govulncheck", &stage.ToolRun{ExitCode: 3, Stdout: []byte("Vulnerability #1: GO-2026-0001\n")}), code: exitcode.Findings, stdout: "vulnerability: 1: GO-2026-0001"},
		"audit broke": {tools: only("govulncheck", &stage.ToolRun{ExitCode: 1}), code: exitcode.Infrastructure, stdout: "failed    "},
	} {
		code, stdout, stderr := run(t, dir, test.tools, "gate")
		if code != test.code || !strings.Contains(stdout, test.stdout) {
			t.Errorf("%s: exit %d\nstdout: %s\nstderr: %s", name, code, stdout, stderr)
		}
	}
}

// No stage reports on a file the configuration leaves out, and a stage still
// reports on the one beside it.
func TestGateLeavesOutExcludedAndGeneratedFiles(t *testing.T) {
	t.Parallel()

	const (
		diff    = "--- a/%[1]s\n+++ b/%[1]s\n"
		issue   = `{"Issues":[{"FromLinter":"errcheck","Text":"unchecked error","Pos":{"Filename":"%s","Line":4,"Column":2}}]}`
		profile = "mode: atomic\nexample.com/fixture/%s:3.1,4.2 9 0\nexample.com/fixture/greet.go:5.1,6.2 1 1\n"
	)

	dir := module(t, map[string]string{
		"codeality-go.yaml": "exclude: ['third/**']\ngenerated: ['api/*.go']\n",
		"third/two.go":      strings.Replace(two, "fixture", "third", 1),
		"api/two.go":        strings.Replace(two, "fixture", "api", 1),
	})

	for name, code := range map[string]exitcode.Code{
		"third/a.go": exitcode.Clean, "api/a.go": exitcode.Clean, "other/a.go": exitcode.Findings,
	} {
		for stageName, tools := range map[string]*stagetest.Tools{
			"format": only("golangci-lint fmt", &stage.ToolRun{ExitCode: 1, Stdout: fmt.Appendf(nil, diff, name)}),
			"lint":   only("golangci-lint run", &stage.ToolRun{ExitCode: 1, Stdout: fmt.Appendf(nil, issue, name)}),
		} {
			if got, stdout, _ := run(t, dir, tools, "gate"); got != code {
				t.Errorf("%s of %s = exit %d\n%s", stageName, name, got, stdout)
			}
		}
	}

	for name, code := range map[string]exitcode.Code{"third/a.go": exitcode.Clean, "other/a.go": exitcode.Findings} {
		if got, stdout, _ := run(t, dir, &stagetest.Tools{Profile: fmt.Sprintf(profile, name)}, "gate"); got != code {
			t.Errorf("coverage of %s = exit %d\n%s", name, got, stdout)
		}
	}
}

func TestGateFormatLeavesNestedModulesToTheirOwnGate(t *testing.T) {
	t.Parallel()

	dir := module(t, map[string]string{"tools/gen/go.mod": goMod})

	for name, want := range map[string]exitcode.Code{
		"tools/gen/a.go": exitcode.Clean, "tools/gen/deep/a.go": exitcode.Clean, "tools/a.go": exitcode.Findings, "a.go": exitcode.Findings,
	} {
		tools := only("golangci-lint fmt", &stage.ToolRun{ExitCode: 1, Stdout: []byte("+++ " + name + "\n")})
		if code, stdout, _ := run(t, dir, tools, "gate"); code != want {
			t.Errorf("unformatted %s = exit %d\n%s", name, code, stdout)
		}
	}
}

// Another golangci-lint on the machine makes the stage wait, not fail.
func TestGateLintWaitsForAnotherRun(t *testing.T) {
	t.Parallel()

	locked := &stagetest.Tools{Runs: map[string]stage.ToolRun{
		"golangci-lint run --output":               {ExitCode: 3, Stderr: []byte("parallel golangci-lint is running")},
		"golangci-lint run --allow-serial-runners": {Stdout: []byte(`{"Issues":[]}`)},
	}}

	if code, stdout, _ := run(t, module(t, nil), locked, "gate"); code != exitcode.Clean {
		t.Errorf("exit %d\n%s", code, stdout)
	}
}

func TestGateStructure(t *testing.T) {
	t.Parallel()

	dir := module(t, map[string]string{"two.go": two})

	code, stdout, _ := run(t, dir, &stagetest.Tools{}, "gate")
	if code != exitcode.Findings || !strings.Contains(stdout, "BGO001") {
		t.Errorf("exit %d\n%s", code, stdout)
	}
}

func TestGateFailFastJSON(t *testing.T) {
	t.Parallel()

	tools := only("golangci-lint fmt", &stage.ToolRun{Missing: true})

	code, stdout, _ := run(t, module(t, nil), tools, "gate", "--json", "--fail-fast")

	var report struct {
		Stages []json.RawMessage `json:"stages"`
	}
	if err := json.Unmarshal([]byte(stdout), &report); err != nil {
		t.Fatalf("not JSON: %v\n%s", err, stdout)
	}

	if code != exitcode.Infrastructure || len(report.Stages) != 1 {
		t.Errorf("exit %d with %d stages", code, len(report.Stages))
	}
}

// What a tool leaves behind when it is stopped half way can look like a clean
// answer. The gate fails to run then, and no baseline is written.
func TestGateDoesNotTakeABrokenAnswer(t *testing.T) {
	t.Parallel()

	const cleanDiff = "--- a/third.go\n+++ b/third.go\n"

	dir := module(t, map[string]string{"codeality-go.yaml": "exclude: ['third.go']\n", "third.go": "package fixture\n"})

	for _, test := range []struct {
		name  string
		tools *stagetest.Tools
	}{
		{"format killed", only("golangci-lint fmt", &stage.ToolRun{ExitCode: -1, Stdout: []byte(cleanDiff)})},
		{"format crashed", only("golangci-lint fmt", &stage.ToolRun{ExitCode: 3, Stdout: []byte(cleanDiff)})},
		{"tidy killed", only("go mod tidy", &stage.ToolRun{ExitCode: -1, Stdout: []byte("diff")})},
		{"verify killed", only("go mod verify", &stage.ToolRun{ExitCode: -1, Stderr: []byte(modified)})},
		{"lint killed", only("golangci-lint run", &stage.ToolRun{ExitCode: -1, Stdout: []byte(`{"Issues":[]}`)})},
		{"lint cut short", only("golangci-lint run", &stage.ToolRun{ExitCode: 1, Stdout: []byte(lintIssue[:60])})},
		{"lint silent", only("golangci-lint run", &stage.ToolRun{})},
		{"lint without a list", only("golangci-lint run", &stage.ToolRun{Stdout: []byte(`{"Report":{}}`)})},
		{"lint with a list it lost", only("golangci-lint run", &stage.ToolRun{ExitCode: 1, Stdout: []byte(`{"Issues":[]}`)})},
		{"jscpd killed", only("npx", &stage.ToolRun{ExitCode: -1})},
		{"jscpd cut short", &stagetest.Tools{Report: clone[:40]}},
		{"tests killed", only("go test", &stage.ToolRun{ExitCode: -1, Stdout: []byte("ok")})},
		{"tests without a profile", &stagetest.Tools{NoProfile: true}},
		{"audit killed", only("govulncheck", &stage.ToolRun{ExitCode: -1})},
		{"audit found no packages", only("govulncheck", &stage.ToolRun{ExitCode: 2})},
	} {
		if code, stdout, _ := run(t, dir, test.tools, "gate"); code != exitcode.Infrastructure || !strings.Contains(stdout, "\nfailed ") && !strings.HasPrefix(stdout, "failed ") {
			t.Errorf("%s: exit %d\n%s", test.name, code, stdout)
		}
	}
}
