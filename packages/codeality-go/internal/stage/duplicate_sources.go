package stage

import (
	"fmt"
	"os"

	"github.com/syntopica/codeality/packages/codeality-go/internal/glob"
	"github.com/syntopica/codeality/packages/codeality-go/internal/jscpd"
	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

// duplicateSources returns the files of the module that are compared for
// clones: what the configuration does not exclude, less the files a tool
// wrote and the shared ignore globs, which are relative to the module.
func duplicateSources(env *Env) ([]*source.File, error) {
	module, err := source.Load(os.DirFS(env.Dir), env.Config)
	if err != nil {
		return nil, fmt.Errorf("list the files to compare: %w", err)
	}

	var files []*source.File

	for _, file := range module.Files {
		if file.Role != source.RoleGenerated && !glob.Any(jscpd.Ignore(), file.Path) {
			files = append(files, file)
		}
	}

	return files, nil
}
