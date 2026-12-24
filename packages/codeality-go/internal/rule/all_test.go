package rule_test

import (
	"fmt"
	"slices"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/config"
	"github.com/syntopica/codeality/packages/codeality-go/internal/rule"
)

func TestAllIsInCodeOrder(t *testing.T) {
	t.Parallel()

	codes := make([]string, 0, len(rule.All()))

	for index, current := range rule.All() {
		codes = append(codes, current.Code)

		if want := fmt.Sprintf("BGO%03d", index); current.Code != want || current.Name == "" || current.Check == nil {
			t.Errorf("rule %d = %s %q, want %s with a name and a check", index, current.Code, current.Name, want)
		}
	}

	if !slices.Equal(config.RuleCodes(), codes) {
		t.Errorf("the configuration accepts %q in an override, want %q", config.RuleCodes(), codes)
	}
}
