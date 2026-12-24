package cli

import (
	"fmt"
	"strings"

	"github.com/syntopica/codeality/packages/codeality-go/internal/baseline"
	"github.com/syntopica/codeality/packages/codeality-go/internal/stage"
)

// doesNotCompile lists, one per line, the findings of results that say a file
// does not compile. It is empty when every file does.
func doesNotCompile(results []stage.Result) string {
	var text strings.Builder

	for index := range results {
		for _, item := range results[index].Items {
			if !baseline.Recordable(item.Code) {
				fmt.Fprintf(&text, "  %s:%d:%d: %s: %s\n", item.Path, item.Line, item.Column, item.Code, item.Message)
			}
		}
	}

	return strings.TrimSuffix(text.String(), "\n")
}
