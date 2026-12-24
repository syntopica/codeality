package cli

import (
	"errors"
	"fmt"
	"os"
	"path"
	"path/filepath"
	"slices"
	"strings"

	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

var errNoSuchPath = errors.New("no file to check in or below it")

// modulePaths returns the paths given to "check" as the module names its
// files: relative to its root in dir, with forward slashes. It takes the
// spellings people type, "./internal", "internal/..." and an absolute path
// among them. A path that names nothing is an error, because the run would
// check nothing and pass. A file the module leaves out is not one: a hook
// passes whatever a commit holds, so a note says that it was skipped.
func modulePaths(app *App, module *source.Module, given []string) ([]string, error) {
	paths := make([]string, len(given))

	for index, name := range given {
		paths[index] = modulePath(app.Dir, name)

		switch {
		case isGeneratedFile(module, paths[index]):
			app.fail("skipped " + name + ": the file is generated\n")
		case holdsFile(module, paths[index]):
		case isLeftOut(app.Dir, paths[index]):
			app.fail("skipped " + name + ": the module leaves the file out\n")
		default:
			return nil, fmt.Errorf("check %s: %w", name, errNoSuchPath)
		}
	}

	return paths, nil
}

// isGeneratedFile reports whether name is a generated file of module, which
// no rule looks at.
func isGeneratedFile(module *source.Module, name string) bool {
	return slices.ContainsFunc(module.Files, func(file *source.File) bool {
		return file.Path == name && file.Role == source.RoleGenerated
	})
}

// modulePath names one path relative to the module root. Outside the
// module the result starts with "..", which no file of it matches.
func modulePath(dir, name string) string {
	slashed := filepath.ToSlash(name)
	if slashed == "..." {
		return "."
	}

	if parent, isPattern := strings.CutSuffix(slashed, "/..."); isPattern {
		slashed = parent + "/"
	}

	if native := filepath.FromSlash(slashed); filepath.IsAbs(native) {
		return relativeToModule(dir, native)
	}

	return path.Clean(slashed)
}

// relativeToModule names an absolute path relative to the module root,
// also when only one of the two goes through a symbolic link.
func relativeToModule(dir, name string) string {
	relative := name

	for _, resolve := range []func(string) (string, error){filepath.Abs, filepath.EvalSymlinks} {
		root, rootErr := filepath.Abs(dir)
		if rootErr == nil {
			root, rootErr = resolve(root)
		}

		target, targetErr := resolve(name)
		if rootErr != nil || targetErr != nil {
			continue
		}

		found, err := filepath.Rel(root, target)
		if err != nil {
			continue
		}

		relative = filepath.ToSlash(found)
		if filepath.IsLocal(found) {
			break
		}
	}

	return relative
}

// holdsFile reports whether module has a file at or below name.
func holdsFile(module *source.Module, name string) bool {
	return slices.ContainsFunc(module.Files, func(file *source.File) bool { return isWithin(file.Path, name) })
}

// isLeftOut reports whether name is a Go file below dir that the module
// leaves out, as one under testdata or an "exclude" glob is. A file of a
// nested module is not: that module's own run checks it.
func isLeftOut(dir, name string) bool {
	if !strings.HasSuffix(name, ".go") || !filepath.IsLocal(filepath.FromSlash(name)) {
		return false
	}

	info, err := os.Stat(filepath.Join(dir, filepath.FromSlash(name)))
	if err != nil || info.IsDir() {
		return false
	}

	for parent := path.Dir(name); parent != "."; parent = path.Dir(parent) {
		if _, err = os.Stat(filepath.Join(dir, filepath.FromSlash(parent), "go.mod")); err == nil {
			return false
		}
	}

	return true
}
