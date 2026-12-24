package baseline_test

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/baseline"
)

// A write in place empties the file first, and what stops it then leaves half
// a baseline. A second name for the old file shows that it is left alone.
func TestWriteDoesNotTouchTheOldFile(t *testing.T) {
	t.Parallel()

	dir := t.TempDir()
	name, old := filepath.Join(dir, baseline.FileName), filepath.Join(dir, "old")

	if err := os.WriteFile(name, []byte("old"), 0o600); err != nil {
		t.Fatal(err)
	}

	if err := os.Link(name, old); err != nil {
		t.Fatal(err)
	}

	if err := baseline.Write(dir, baseline.New("1.2.3")); err != nil {
		t.Fatal(err)
	}

	if kept, err := os.ReadFile(old); err != nil || string(kept) != "old" {
		t.Errorf("the old file holds %q, %v", kept, err)
	}

	if _, found, err := baseline.Read(dir); !found || err != nil {
		t.Errorf("Read = found %v, %v", found, err)
	}
}

func TestWriteThatFailsLeavesNothingBehind(t *testing.T) {
	t.Parallel()

	dir := t.TempDir()
	if err := os.Mkdir(filepath.Join(dir, baseline.FileName), 0o750); err != nil {
		t.Fatal(err)
	}

	if err := baseline.Write(dir, baseline.New("1.2.3")); err == nil {
		t.Error("Write over a directory did not fail")
	}

	entries, err := os.ReadDir(dir)
	if err != nil || len(entries) != 1 {
		t.Errorf("the module holds %v, %v", entries, err)
	}
}
