package check

import (
	"sort"
	"strings"

	"github.com/syntopica/codeality/packages/codeality-go/internal/config"
	"github.com/syntopica/codeality/packages/codeality-go/internal/finding"
	"github.com/syntopica/codeality/packages/codeality-go/internal/rule"
	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

// Run applies every rule to every file of module and returns the findings
// the configuration does not override, ordered by path, position and code.
func Run(module *source.Module, cfg *config.Config) []finding.Finding {
	in := rule.NewInput(module, cfg)

	var findings []finding.Finding

	for _, file := range module.Files {
		if file.Role != source.RoleGenerated {
			findings = append(findings, checkFile(in, cfg, file)...)
		}
	}

	sort.SliceStable(findings, func(i, j int) bool { return findings[i].Compare(&findings[j]) < 0 })

	return findings
}

// checkFile applies to file the rules nothing turns off for it. Only the first
// one, about parse errors, can judge a file with one.
func checkFile(in *rule.Input, cfg *config.Config, file *source.File) []finding.Finding {
	rules := rule.All()

	applicable := rules[1:]
	if file.ParseErr != nil {
		applicable = rules[:1]
	}

	var findings []finding.Finding

	for _, current := range applicable {
		if overridden(cfg, file.Path, current.Code) {
			continue
		}

		for _, violation := range current.Check(in, file) {
			if violation.OfDirectory && directoryOverridden(in, cfg, file, current.Code) {
				continue
			}

			fingerprint, aliases := identify(in, file, current.Code, &violation)

			findings = append(findings, finding.Finding{
				Path:    file.Path,
				Line:    violation.Line,
				Column:  violation.Column,
				Code:    current.Code,
				Rule:    current.Name,
				Message: violation.Message,
				// A rule may cut a long subject inside a character. Recorded
				// fingerprints hold the cut one, so only the report is mended.
				Subject:     strings.ToValidUTF8(violation.Subject, ""),
				Fingerprint: fingerprint,
				Aliases:     aliases,
			})
		}
	}

	return findings
}
