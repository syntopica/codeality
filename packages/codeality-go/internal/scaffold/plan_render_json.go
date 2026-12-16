package scaffold

import (
	"encoding/json"
	"fmt"
	"path/filepath"
)

// RenderJSON returns one planned file as a JSON line, its path relative to
// the module in dir instead of the root of the plan.
func (p *Plan) RenderJSON(planned *PlannedFile, dir string) (string, error) {
	module, err := filepath.Abs(dir)
	if err != nil {
		return "", fmt.Errorf("resolve %s: %w", dir, err)
	}

	relative, err := filepath.Rel(module, filepath.Join(p.Root, filepath.FromSlash(planned.Path)))
	if err != nil {
		return "", fmt.Errorf("locate %s from %s: %w", planned.Path, module, err)
	}

	line, err := json.Marshal(map[string]string{
		"path":        filepath.ToSlash(relative),
		"disposition": string(planned.Disposition),
		"detail":      planned.Detail,
		"content":     planned.Content,
	})
	if err != nil {
		return "", fmt.Errorf("encode %s: %w", planned.Path, err)
	}

	return string(line) + "\n", nil
}
