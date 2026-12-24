package source

import (
	"fmt"
	"io/fs"
	"path"
	"strings"

	"github.com/syntopica/codeality/packages/codeality-go/internal/config"
	"github.com/syntopica/codeality/packages/codeality-go/internal/glob"
)

// Load parses every Go file of the module rooted at fsys that the go command
// would build and the configuration does not exclude.
func Load(fsys fs.FS, cfg *config.Config) (*Module, error) {
	modPath, err := ModulePath(fsys)
	if err != nil {
		return nil, err
	}

	module := &Module{Path: modPath}

	err = fs.WalkDir(fsys, ".", func(name string, entry fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}

		if entry.IsDir() {
			module.HasCmd = module.HasCmd || name == "cmd"

			return dirVerdict(fsys, name)
		}

		return addFile(fsys, name, cfg, module)
	})
	if err != nil {
		return nil, fmt.Errorf("walk module: %w", err)
	}

	return module, nil
}

// addFile parses name into module unless it is not Go, is excluded or
// is never built.
func addFile(fsys fs.FS, name string, cfg *config.Config, module *Module) error {
	if !strings.HasSuffix(name, ".go") || hidden(name) || glob.Any(cfg.Exclude, name) {
		return nil
	}

	if glob.Any(cfg.Generated, name) && glob.Any(cfg.Roles.Data, name) {
		return &config.InvalidError{Reason: name + " is claimed by both generated and roles.data"}
	}

	file, err := parseFile(fsys, name)
	if err != nil {
		return err
	}

	if neverBuilt(file.Constraint) {
		return nil
	}

	file.Role = roleOf(file, cfg)
	module.Files = append(module.Files, file)

	return nil
}

// dirVerdict skips the directories the go command ignores, and nested
// modules, which are checked by their own run.
func dirVerdict(fsys fs.FS, name string) error {
	if name == "." {
		return nil
	}

	// A vendor directory at the module root holds dependencies. One further
	// down is an ordinary package, whose subdirectories the go command skips.
	if name == "vendor" || path.Base(path.Dir(name)) == "vendor" {
		return fs.SkipDir
	}

	if path.Base(name) == "testdata" || hidden(name) {
		return fs.SkipDir
	}

	if _, err := fs.Stat(fsys, path.Join(name, "go.mod")); err == nil {
		return fs.SkipDir
	}

	return nil
}

// hidden reports whether the go command ignores name, a file or a directory,
// because of how it starts. Editors leave such files behind, some of them as
// links that lead nowhere.
func hidden(name string) bool {
	base := path.Base(name)

	return strings.HasPrefix(base, ".") || strings.HasPrefix(base, "_")
}
