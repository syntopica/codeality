package baseline_test

import (
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/baseline"
)

func TestReadRoundTrip(t *testing.T) {
	t.Parallel()

	dir := t.TempDir()

	if _, found, err := baseline.Read(dir); found || err != nil {
		t.Fatalf("Read of a module without a baseline = found %v, %v", found, err)
	}

	written := baseline.New("1.2.3")
	written.Record("structure", []string{"a", "a", "b"})

	if err := baseline.Write(dir, written); err != nil {
		t.Fatal(err)
	}

	read, found, err := baseline.Read(dir)
	if err != nil || !found {
		t.Fatalf("Read = found %v, %v", found, err)
	}

	section, ok := read.Section("structure")
	if !ok || section["a"] != 2 || section["b"] != 1 || read.ToolVersion != "1.2.3" {
		t.Errorf("read back %+v", read)
	}
}

func TestReadRejectsUnusableFiles(t *testing.T) {
	t.Parallel()

	for name, test := range map[string]struct{ content, advice string }{
		"cut short":      {"{", "delete it and run baseline create"},
		"merge conflict": {"<<<<<<< HEAD\n{}\n=======\n{}\n>>>>>>> other\n", "resolve its merge conflict"},
		"wrong version":  {`{"schemaVersion": 9, "sections": {}}`, "install the version that wrote it"},
	} {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			dir := t.TempDir()
			if err := os.WriteFile(filepath.Join(dir, baseline.FileName), []byte(test.content), 0o600); err != nil {
				t.Fatal(err)
			}

			if _, _, err := baseline.Read(dir); !errors.Is(err, baseline.ErrUnreadable) || !strings.Contains(err.Error(), test.advice) {
				t.Fatalf("Read error = %v, want ErrUnreadable that says %q", err, test.advice)
			}
		})
	}
}
