package stage

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"

	"github.com/syntopica/codeality/packages/codeality-go/internal/jscpd"
)

// jscpdSettings is the configuration file handed to jscpd. It names every
// file to compare and has no ignore globs: jscpd matches those against
// absolute paths, so a checkout below a directory called "build" would
// compare nothing.
type jscpdSettings struct {
	MinTokens int      `json:"minTokens"`
	Format    []string `json:"format"`
	Path      []string `json:"path"`
	Absolute  bool     `json:"absolute"`
	Reporters []string `json:"reporters"`
	Output    string   `json:"output"`
	Silent    bool     `json:"silent"`
}

// runJscpd compares files, named relative to the module root. The report is
// nil when jscpd is missing or did not write one.
func runJscpd(ctx context.Context, env *Env, files []string) (ToolRun, *jscpdReport, error) {
	paths, err := absolute(env.Dir, files)
	if err != nil {
		return ToolRun{}, nil, err
	}

	work, err := os.MkdirTemp("", "codeality-go-jscpd-")
	if err != nil {
		return ToolRun{}, nil, fmt.Errorf("make a scratch directory: %w", err)
	}

	defer func() { _ = os.RemoveAll(work) }()

	settings, err := json.Marshal(jscpdSettings{
		MinTokens: env.Config.Duplicates.MinTokens,
		Format:    []string{"go"},
		Path:      paths,
		Reporters: []string{"json"},
		Output:    work,
		Silent:    true,
	})
	if err != nil {
		return ToolRun{}, nil, fmt.Errorf("encode the jscpd settings: %w", err)
	}

	scratch, err := os.OpenRoot(work)
	if err != nil {
		return ToolRun{}, nil, fmt.Errorf("open the scratch directory: %w", err)
	}

	defer func() { _ = scratch.Close() }()

	if err = scratch.WriteFile("jscpd.json", settings, filePermissions); err != nil {
		return ToolRun{}, nil, fmt.Errorf("write the jscpd settings: %w", err)
	}

	run := env.Run(ctx, env.Dir, "npx", "--yes", "jscpd@"+jscpd.Version,
		"--config", filepath.Join(work, "jscpd.json"))

	raw, err := scratch.ReadFile("jscpd-report.json")
	if run.Missing || run.ExitCode != 0 || err != nil {
		return run, nil, nil
	}

	var report jscpdReport
	if err = json.Unmarshal(raw, &report); err != nil {
		return run, nil, fmt.Errorf("unreadable jscpd report: %w", err)
	}

	return run, &report, nil
}

// absolute returns files, named relative to dir, as absolute paths: jscpd
// resolves a relative one against its settings file.
func absolute(dir string, files []string) ([]string, error) {
	root, err := filepath.Abs(dir)
	if err != nil {
		return nil, fmt.Errorf("resolve %s: %w", dir, err)
	}

	paths := make([]string, len(files))
	for index, file := range files {
		paths[index] = filepath.Join(root, filepath.FromSlash(file))
	}

	return paths, nil
}
