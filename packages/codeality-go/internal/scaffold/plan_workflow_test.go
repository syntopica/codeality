package scaffold_test

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"go.yaml.in/yaml/v3"
)

const otherJob = `  dart:
    name: codeality-dart
    runs-on: ubuntu-latest
    steps:
      - run: echo dart # kept
`

func TestPlanWorkflowMergesBesideOtherJobs(t *testing.T) {
	t.Parallel()

	root, module := repository(t, "svc")
	workflow := filepath.Join(root, ".github", "workflows", "codeality.yml")
	existing := "name: codeality\non:\n  workflow_call:\njobs:\n" + otherJob
	write(t, workflow, existing)

	merged := plan(t, module, true)
	if got := dispositions(merged); !strings.Contains(got, ".github/workflows/codeality.yml=merge") {
		t.Fatalf("plan = %s", got)
	}

	apply(t, merged, false)

	after := read(t, workflow)
	if !strings.HasPrefix(after, existing) || !strings.Contains(after, "\n  go-svc:\n") {
		t.Fatalf("the merge changed another job or did not add this one:\n%s", after)
	}

	// An edited job is a conflict; forcing it restores the job and still
	// leaves the other one alone.
	write(t, workflow, strings.Replace(after, "codeality-go gate", "true", 1))

	conflicted := plan(t, module, true)
	if conflicted.Conflicts() != 1 {
		t.Fatalf("an edited job is not a conflict: %s", dispositions(conflicted))
	}

	apply(t, conflicted, true)

	if restored := read(t, workflow); restored != after {
		t.Errorf("forcing did not restore the workflow:\n%s", restored)
	}
}

// Two modules whose paths differ only in punctuation keep a job each, and a
// second plan finds both current.
func TestPlanWorkflowNumbersJobsOfOneID(t *testing.T) {
	t.Parallel()

	root, first := repository(t, "apps/a-b")

	second := filepath.Join(root, "apps", "a", "b")
	if err := os.MkdirAll(second, 0o750); err != nil {
		t.Fatal(err)
	}

	apply(t, plan(t, first, true), false)
	apply(t, plan(t, second, true), false)

	workflow := read(t, filepath.Join(root, ".github", "workflows", "codeality.yml"))
	if !strings.Contains(workflow, "\n  go-apps-a-b:\n") || !strings.Contains(workflow, "\n  go-apps-a-b-2:\n") {
		t.Fatalf("workflow = %s", workflow)
	}

	for _, module := range []string{first, second} {
		if got := dispositions(plan(t, module, true)); !strings.Contains(got, "codeality.yml=unchanged") {
			t.Errorf("second plan of %s = %s", module, got)
		}
	}
}

// Forcing replaces the job of the module, whatever else has a key of its
// name and however its own key is written.
func TestPlanWorkflowReplacesOnlyItsJob(t *testing.T) {
	t.Parallel()

	const (
		header = "name: codeality\non:\n  workflow_call:\njobs:\n"
		matrix = "  build:\n    strategy:\n      matrix:\n        go: ['1.26']\n    outputs:\n      go: x\n" +
			"    runs-on: ubuntu-latest\n    steps:\n      - run: go build ./...\n"
		body = "    runs-on: ubuntu-latest\n# Not indented, and still inside the job.\n    steps:\n      - run: |\n          go:\n\n          true\n"
		next = "\n  # About the next job.\n" + otherJob
		tail = "\nenv:\n  go: 1\n"
	)

	for name, test := range map[string]struct{ existing, want string }{
		"nested keys":       {existing: header + matrix + "  go:\n" + body, want: header + matrix + "{job}"},
		"trailing comment":  {existing: header + matrix + "  go: # pinned by us\n" + body, want: header + matrix + "{job}"},
		"quoted key":        {existing: header + "  'go':\n" + body + next, want: header + next + "{job}"},
		"space before mark": {existing: header + "  go :\n" + body + next + tail, want: header + next + "{job}" + tail},
	} {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			fresh, clean := repository(t, ".")
			apply(t, plan(t, clean, true), false)

			_, job, _ := strings.Cut(read(t, filepath.Join(fresh, ".github", "workflows", "codeality.yml")), "\njobs:\n")

			root, module := repository(t, ".")
			workflow := filepath.Join(root, ".github", "workflows", "codeality.yml")
			write(t, workflow, test.existing)

			conflicted := plan(t, module, true)
			if conflicted.Conflicts() != 1 {
				t.Fatalf("plan = %s", dispositions(conflicted))
			}

			apply(t, conflicted, true)

			if got, want := read(t, workflow), strings.Replace(test.want, "{job}", job, 1); got != want {
				t.Errorf("forced workflow:\n%s\nwant:\n%s", got, want)
			}
		})
	}
}

func TestPlanWorkflowFollowsTheIndentation(t *testing.T) {
	t.Parallel()

	root, module := repository(t, ".")
	workflow := filepath.Join(root, ".github", "workflows", "codeality.yml")
	existing := "on: push\r\njobs:\r\n    build:\r\n        runs-on: ubuntu-latest\r\n\r\n        steps:\r\n            - run: make\r\n"
	write(t, workflow, existing)

	apply(t, plan(t, module, true), false)

	if after := read(t, workflow); !strings.HasPrefix(after, existing) || !strings.Contains(after, "\r\n    go:\r\n      name:") {
		t.Errorf("workflow:\n%s", after)
	}

	if got := dispositions(plan(t, module, true)); !strings.Contains(got, "codeality.yml=unchanged") {
		t.Errorf("the job that was added is not current: %s", got)
	}
}

// A CRLF workflow stays CRLF, when the job is added and when it is replaced,
// with or without an end on its last line.
func TestPlanWorkflowKeepsCRLF(t *testing.T) {
	t.Parallel()

	const existing = "on: push\r\njobs:\r\n  build:\r\n    runs-on: ubuntu-latest"

	for name, workflow := range map[string]string{"ended": existing + "\r\n", "open": existing} {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			root, module := repository(t, ".")
			path := filepath.Join(root, ".github", "workflows", "codeality.yml")
			write(t, path, workflow)
			apply(t, plan(t, module, true), false)

			added := read(t, path)
			write(t, path, strings.TrimSuffix(strings.Replace(added, "codeality-go gate", "true", 1), "\r\n"))
			apply(t, plan(t, module, true), true)

			for _, after := range []string{added, read(t, path)} {
				if !strings.Contains(after, "\r\n  go:\r\n") || strings.Count(after, "\n") != strings.Count(after, "\r\n") ||
					strings.Contains(after, "\r\r") {
					t.Errorf("line ends = %q", after)
				}
			}
		})
	}
}

// A workflow the edit would break is left to a person, --force or not.
func TestPlanWorkflowLeavesWhatItCannotEdit(t *testing.T) {
	t.Parallel()

	for name, existing := range map[string]string{
		"duplicate jobs": "jobs:\n  go:\n    name: a\n  go:\n    name: b\n",
		"not YAML":       "jobs: [\n",
		"flow mapping":   "jobs: {build: {name: a}}\n",
		"no jobs block":  "on: push\n",
	} {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			root, module := repository(t, ".")
			workflow := filepath.Join(root, ".github", "workflows", "codeality.yml")
			write(t, workflow, existing)

			planned := plan(t, module, true)
			if planned.Conflicts() != 1 {
				t.Errorf("plan = %s", dispositions(planned))
			}

			apply(t, planned, true)

			if got := read(t, workflow); got != existing {
				t.Errorf("the workflow was changed:\n%s", got)
			}
		})
	}
}

func TestPlanWorkflowCachesModuleFiles(t *testing.T) {
	t.Parallel()

	tests := []struct {
		module     string
		job        string
		cachePaths string
	}{
		{module: ".", job: "go", cachePaths: "go.mod\ngo.sum"},
		{module: "services/billing", job: "go-services-billing", cachePaths: "services/billing/go.mod\nservices/billing/go.sum"},
	}

	for _, test := range tests {
		t.Run(test.job, func(t *testing.T) {
			t.Parallel()

			root, module := repository(t, test.module)
			write(t, filepath.Join(module, "go.mod"), "module example.com/billing\n\ngo 1.27.4\n")
			apply(t, plan(t, module, true), false)

			var workflow struct {
				Jobs map[string]struct {
					Steps []struct {
						Uses string            `yaml:"uses"`
						With map[string]string `yaml:"with"`
					} `yaml:"steps"`
				} `yaml:"jobs"`
			}

			content := read(t, filepath.Join(root, ".github", "workflows", "codeality.yml"))
			if err := yaml.Unmarshal([]byte(content), &workflow); err != nil {
				t.Fatal(err)
			}

			for _, step := range workflow.Jobs[test.job].Steps {
				if !strings.HasPrefix(step.Uses, "actions/setup-go@") {
					continue
				}

				if got := strings.TrimSpace(step.With["cache-dependency-path"]); got != test.cachePaths {
					t.Errorf("cache-dependency-path = %q, want %q", got, test.cachePaths)
				}

				return
			}

			t.Fatal("setup-go step is missing")
		})
	}
}
