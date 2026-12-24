package rule_test

import (
	"slices"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/config"
	"github.com/syntopica/codeality/packages/codeality-go/internal/rule"
	"github.com/syntopica/codeality/packages/codeality-go/internal/ruletest"
)

func TestPackageMatchesDirectory(t *testing.T) {
	t.Parallel()

	cfg := config.Default()

	files := map[string]string{
		"root.go":                    "package demo\n",
		"internal/job/lease.go":      "package job\n",
		"internal/job/lease_test.go": "package job_test\n",
		"internal/job/other.go":      "package work\n",
		"internal/host_state/a.go":   "package host_state\n",
		"internal/hoststate/a.go":    "package hostState\n",
		"internal/wire-format/a.go":  "package wireformat\n",
		"internal/reserved/a.go":     "package internal\n",
		"cmd/demo-cli/main.go":       "package main\n",
	}
	want := []string{
		"internal/host_state/a.go:1 host_state",
		"internal/hoststate/a.go:1 hostState",
		"internal/job/other.go:1 work",
		"internal/reserved/a.go:1 internal",
	}

	got := ruletest.Violations(t, rule.PackageMatchesDirectory(), cfg, files)
	if !slices.Equal(got, want) {
		t.Errorf("violations = %q\nwant %q", got, want)
	}
}

func TestPackageMatchesDirectoryOfAMajorVersion(t *testing.T) {
	t.Parallel()

	files := map[string]string{
		"api/v2/a.go":           "package api\n",
		"api/v2/a_test.go":      "package api_test\n",
		"api/v3/a.go":           "package v3\n",
		"api/v4/a.go":           "package client\n",
		"api/v5/a.go":           "package v2\n",
		"api/v2/inner/a.go":     "package api\n",
		"api/v1beta1/a.go":      "package v1beta1\n",
		"go-api/v2/a.go":        "package api\n",
		"v2/a.go":               "package demo\n",
		"v3/a.go":               "package other\n",
		"internal/version/a.go": "package v2\n",
	}
	want := []string{
		"api/v2/inner/a.go:1 api", "api/v4/a.go:1 client", "api/v5/a.go:1 v2", "internal/version/a.go:1 v2", "v3/a.go:1 other",
	}

	got := ruletest.Violations(t, rule.PackageMatchesDirectory(), nil, files)
	if !slices.Equal(got, want) {
		t.Errorf("violations = %q\nwant %q", got, want)
	}
}
