package baseline

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
)

const filePermissions = 0o644

// Write stores file as the baseline of the module in dir. Keys are sorted,
// so the file diffs cleanly. A write that fails, on a full disk for example,
// leaves the baseline that was there.
func Write(dir string, file *File) error {
	raw, err := json.MarshalIndent(file, "", "  ")
	if err != nil {
		return fmt.Errorf("encode baseline: %w", err)
	}

	root, err := os.OpenRoot(dir)
	if err != nil {
		return fmt.Errorf("open %s: %w", dir, err)
	}

	defer func() { _ = root.Close() }()

	// The process number keeps two runs from writing the same file.
	temporary := fmt.Sprintf("%s.%d.tmp", FileName, os.Getpid())

	err = root.WriteFile(temporary, append(raw, '\n'), filePermissions)
	if err == nil {
		err = root.Rename(temporary, FileName)
	}

	if err != nil {
		return fmt.Errorf("write %s: %w", FileName, errors.Join(err, root.RemoveAll(temporary)))
	}

	return nil
}
