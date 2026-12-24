package config_test

import (
	"errors"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/config"
)

func writeConfig(t *testing.T, content string) string {
	t.Helper()

	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, config.FileName), []byte(content), 0o600); err != nil {
		t.Fatal(err)
	}

	return dir
}

func TestLoadMissingFileIsDefault(t *testing.T) {
	t.Parallel()

	cfg, err := config.Load(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}

	if cfg.Limits.MaxFileLines != 200 || !cfg.Race || cfg.CoverageThreshold != 80 {
		t.Errorf("unexpected defaults: %+v", cfg)
	}
}

func TestLoadFileWithoutSettingsIsDefault(t *testing.T) {
	t.Parallel()

	for name, content := range map[string]string{
		"empty":           "",
		"blank lines":     "\n\n",
		"only comments":   "# schema-version: 1\n\n# race: false\n",
		"document marker": "---\n# nothing yet\n",
	} {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			cfg, err := config.Load(writeConfig(t, content))
			if err != nil {
				t.Fatal(err)
			}

			if !reflect.DeepEqual(cfg, config.Default()) {
				t.Errorf("Load = %+v, want the defaults", cfg)
			}
		})
	}
}

func TestLoadOverlaysDefaults(t *testing.T) {
	t.Parallel()

	dir := writeConfig(t, "schema-version: 1\nrace: false\nlimits:\n  max-file-lines: 120\n")

	cfg, err := config.Load(dir)
	if err != nil {
		t.Fatal(err)
	}

	if cfg.Race || cfg.Limits.MaxFileLines != 120 || cfg.Limits.TestMaxFileLines != 400 {
		t.Errorf("file did not overlay the defaults: %+v", cfg)
	}
}

func TestLoadRejects(t *testing.T) {
	t.Parallel()

	cases := map[string]string{
		"unknown key":             "schema-version: 1\nsurprise: true\n",
		"wrong schema":            "schema-version: 2\n",
		"zero limit":              "limits:\n  max-file-lines: 0\n",
		"coverage out of range":   "coverage-threshold: 101\n",
		"coverage not a number":   "coverage-threshold: .nan\n",
		"clones of nothing":       "duplicates:\n  min-tokens: 0\n",
		"negative clones":         "duplicates:\n  min-tokens: -5\n",
		"threshold not a number":  "duplicates:\n  threshold: .nan\n",
		"threshold out of range":  "duplicates:\n  threshold: 100.5\n",
		"negative threshold":      "duplicates:\n  threshold: -1\n",
		"override without reason": "overrides:\n  - paths: [a.go]\n    disable: [BGO006]\n",
		"override of no rule":     "overrides:\n  - paths: [a.go]\n    disable: [BGO004, BGO999]\n    reason: A test.\n",
		"override by rule name":   "overrides:\n  - paths: [a.go]\n    disable: [no-inline-sql]\n    reason: A test.\n",
		"malformed yaml":          "limits: [\n",
		"cut short":               "exclude: ['a",
	}

	for name, content := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			_, err := config.Load(writeConfig(t, content))

			if _, ok := errors.AsType[*config.InvalidError](err); !ok {
				t.Fatalf("Load error = %v, want InvalidError", err)
			}
		})
	}
}

func TestLoadAcceptsTheEndsOfARange(t *testing.T) {
	t.Parallel()

	cfg, err := config.Load(writeConfig(t, "coverage-threshold: 0\ntest-budget-seconds: 0\nduplicates:\n  min-tokens:\n  threshold: 100\n"))
	if err != nil {
		t.Fatal(err)
	}

	if cfg.CoverageThreshold != 0 || cfg.TestBudgetSeconds != 0 || cfg.Duplicates.MinTokens != 70 || cfg.Duplicates.Threshold != 100 {
		t.Errorf("Load = %+v", cfg)
	}
}

func TestLoadNamesTheMalformedGlob(t *testing.T) {
	t.Parallel()

	for key, content := range map[string]string{
		"exclude":          "exclude: ['ok/**', 'lib/[']\n",
		"generated":        "generated: ['lib/[']\n",
		"roles.data":       "roles:\n  data: ['lib/[']\n",
		"public-packages":  "public-packages: ['lib/[']\n",
		"sql-globs":        "sql-globs: ['lib/[']\n",
		"test-files":       "test-files: ['lib/[']\n",
		"coverage-exclude": "coverage-exclude: ['lib/[']\n",
		"overrides.paths":  "overrides:\n  - paths: ['lib/[']\n    disable: [BGO006]\n    reason: A test.\n",
	} {
		_, err := config.Load(writeConfig(t, content))

		if _, ok := errors.AsType[*config.InvalidError](err); !ok || !strings.Contains(err.Error(), key+`: "lib/["`) {
			t.Errorf("%s: Load error = %v, want one that names the key and the pattern", key, err)
		}
	}
}
