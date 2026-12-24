package cli_test

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/exitcode"
	"github.com/syntopica/codeality/packages/codeality-go/internal/stagetest"
)

func TestCheck(t *testing.T) {
	t.Parallel()

	clean := module(t, nil)
	dirty := module(t, map[string]string{"two.go": two, "inner/two.go": strings.Replace(two, "fixture", "inner", 1)})

	for _, test := range []struct {
		dir    string
		args   []string
		code   exitcode.Code
		stdout string
	}{
		{dir: clean, args: []string{"check"}, code: exitcode.Clean, stdout: "no findings"},
		{dir: dirty, args: []string{"check"}, code: exitcode.Findings, stdout: "two.go:"},
		{dir: dirty, args: []string{"check", "inner", "--fail-fast"}, code: exitcode.Findings, stdout: "1 finding"},
		{dir: dirty, args: []string{"check", "greet.go"}, code: exitcode.Clean, stdout: "no findings"},
		{dir: dirty, args: []string{"check", "--format", "xml"}, code: exitcode.Config},
		{dir: dirty, args: []string{"check", "--format"}, code: exitcode.Config},
	} {
		code, stdout, stderr := run(t, test.dir, &stagetest.Tools{}, test.args...)
		if code != test.code || !strings.Contains(stdout, test.stdout) {
			t.Errorf("%v = exit %d\nstdout: %s\nstderr: %s", test.args, code, stdout, stderr)
		}
	}
}

func TestCheckPaths(t *testing.T) {
	t.Parallel()

	inner := strings.Replace(two, "fixture", "inner", 1)
	dir := module(t, map[string]string{
		"two.go": two, "inner/two.go": inner, "innermost.go": "package fixture\n",
		"inner/testdata/sample.go": inner, "third/two.go": inner, "docs/README.md": "no Go here\n",
		"nested/go.mod": goMod, "nested/two.go": two, "codeality-go.yaml": "exclude: ['third/**']\n",
	})

	link := filepath.Join(t.TempDir(), "link")
	if err := os.Symlink(dir, link); err != nil {
		t.Fatal(err)
	}

	const innerFinding, rootFinding = "\ninner/two.go:", "\ntwo.go:"

	for name, want := range map[string]struct {
		code        exitcode.Code
		inner, root bool
	}{
		"./...":                               {code: exitcode.Findings, inner: true, root: true},
		"...":                                 {code: exitcode.Findings, inner: true, root: true},
		".":                                   {code: exitcode.Findings, inner: true, root: true},
		dir:                                   {code: exitcode.Findings, inner: true, root: true},
		dir + "/...":                          {code: exitcode.Findings, inner: true, root: true},
		"inner/":                              {code: exitcode.Findings, inner: true},
		"./inner":                             {code: exitcode.Findings, inner: true},
		"./inner/...":                         {code: exitcode.Findings, inner: true},
		"inner/two.go":                        {code: exitcode.Findings, inner: true},
		filepath.Join(dir, "inner"):           {code: exitcode.Findings, inner: true},
		filepath.Join(link, "inner"):          {code: exitcode.Findings, inner: true},
		filepath.Join(dir, "two.go"):          {code: exitcode.Findings, root: true},
		"./greet.go":                          {code: exitcode.Clean},
		"inner/testdata/sample.go":            {code: exitcode.Clean},
		filepath.Join(dir, "third", "two.go"): {code: exitcode.Clean},
		"iner":                                {code: exitcode.Config},
		"inne":                                {code: exitcode.Config},
		"inner/gone.go":                       {code: exitcode.Config},
		"docs":                                {code: exitcode.Config},
		"docs/README.md":                      {code: exitcode.Config},
		"nested/two.go":                       {code: exitcode.Config},
		"../elsewhere":                        {code: exitcode.Config},
		filepath.Join(filepath.Dir(dir), "x"): {code: exitcode.Config},
	} {
		code, stdout, stderr := run(t, dir, &stagetest.Tools{}, "check", name)

		found := "\n" + stdout
		if code != want.code || strings.Contains(found, innerFinding) != want.inner || strings.Contains(found, rootFinding) != want.root {
			t.Errorf("check %s = exit %d\nstdout: %s\nstderr: %s", name, code, stdout, stderr)
		}
	}

	// One wrong path is not covered up by a right one beside it.
	if code, _, stderr := run(t, dir, &stagetest.Tools{}, "check", "inner", "iner"); code != exitcode.Config || !strings.Contains(stderr, "iner") {
		t.Errorf("exit %d: %s", code, stderr)
	}
}

func TestCheckJSON(t *testing.T) {
	t.Parallel()

	dir := module(t, map[string]string{"two.go": two})

	code, stdout, _ := run(t, dir, &stagetest.Tools{}, "check", "--format", "json")

	var report struct {
		Roots    []string `json:"roots"`
		Findings []struct {
			Code string `json:"code"`
			Path string `json:"path"`
		} `json:"findings"`
	}
	if err := json.Unmarshal([]byte(stdout), &report); err != nil {
		t.Fatalf("not JSON: %v\n%s", err, stdout)
	}

	if code != exitcode.Findings || len(report.Roots) != 1 || len(report.Findings) == 0 || report.Findings[0].Path != "two.go" {
		t.Errorf("exit %d, report %+v", code, report)
	}
}

func TestCheckOutsideAModule(t *testing.T) {
	t.Parallel()

	if code, _, _ := run(t, t.TempDir(), &stagetest.Tools{}, "check"); code != exitcode.Config {
		t.Errorf("exit %d outside a module", code)
	}
}
