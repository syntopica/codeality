package rule_test

import (
	"slices"
	"testing"
	"testing/fstest"

	"github.com/syntopica/codeality/packages/codeality-go/internal/config"
	"github.com/syntopica/codeality/packages/codeality-go/internal/rule"
	"github.com/syntopica/codeality/packages/codeality-go/internal/ruletest"
	"github.com/syntopica/codeality/packages/codeality-go/internal/source"
)

func TestFileMatchesUnit(t *testing.T) {
	t.Parallel()

	cfg := config.Default()

	files := map[string]string{
		"internal/job/lease.go":        "package job\n\ntype Lease struct{}\n",
		"internal/job/http_server.go":  "package job\n\ntype HTTPServer struct{}\n",
		"internal/job/renamed.go":      "package job\n\nfunc CompleteAttempt() {}\n",
		"internal/job/host_linux.go":   "package job\n\nfunc host() {}\n",
		"internal/job/lease_expiry.go": "package job\n\nfunc (l *Lease) Left() int { return 0 }\n",
		"internal/job/lease_linux.go":  "package job\n\nfunc (l *Lease) Lock() {}\n",
		"internal/job/lease_js.go":     "//go:build js\n\npackage job\n\nfunc (l *Lease) Lock() {}\n",
		"internal/job/expiry_linux.go": "package job\n\nfunc (l *Lease) Late() bool { return false }\n",
		"internal/bare/lease.go":       "package bare\n\nfunc (l *Lease) Late() bool { return false }\n",
		"internal/job/expiry.go":       "package job\n\nfunc (l *Lease) Late() bool { return false }\n",
		"internal/job/ambiguous.go":    "package job\n\nfunc a() {}\n\nfunc b() {}\n",
		"internal/job/renamed_test.go": "package job\n\nfunc TestOther() {}\n",
		"cmd/demo/main.go":             "package main\n\nfunc main() {}\n",
		"cmd/other/server.go":          "package main\n\nfunc main() {}\n",
	}
	want := []string{
		"cmd/other/server.go:1 main",
		"internal/bare/lease.go:3 Lease",
		"internal/job/expiry.go:3 Lease",
		"internal/job/expiry_linux.go:3 Lease",
		"internal/job/renamed.go:3 CompleteAttempt",
	}

	got := ruletest.Violations(t, rule.FileMatchesUnit(), cfg, files)
	if !slices.Equal(got, want) {
		t.Errorf("violations = %q\nwant %q", got, want)
	}
}

func TestFileMatchesUnitAcceptsBuildVariants(t *testing.T) {
	t.Parallel()

	const other = "//go:build !unix\n\n"

	files := map[string]string{
		"internal/lock/acquire_linux.go":     "package lock\n\nfunc Acquire() {}\n",
		"internal/lock/acquire_unix.go":      "//go:build unix && !linux\n\npackage lock\n\nfunc Acquire() {}\n",
		"internal/lock/acquire_other.go":     other + "package lock\n\nfunc Acquire() {}\n",
		"internal/lock/try_lock_no_cgo.go":   other + "package lock\r\n\r\nfunc tryLock() {}\n\nfunc wait() {}\n",
		"cmd/demo/main_other.go":             other + "package main\n\nfunc main() {}\n",
		"cmd/demo/server_other.go":           other + "package main\n\nfunc main() {}\n",
		"internal/lock/acquires_other.go":    other + "package lock\n\nfunc Acquire() {}\n",
		"internal/lock/release_untagged.go":  "package lock\n\nfunc Release() {}\n",
		"internal/lock/release_late.go":      "package lock\n\n//go:build !unix\n\nfunc Release() {}\n",
		"internal/lock/release_mentioned.go": "// The line //go:build unix is missing.\n\npackage lock\n\nfunc Release() {}\n",
	}
	want := []string{
		"cmd/demo/server_other.go:3 main",
		"internal/lock/acquires_other.go:5 Acquire",
		"internal/lock/release_late.go:5 Release",
		"internal/lock/release_mentioned.go:5 Release",
		"internal/lock/release_untagged.go:3 Release",
	}

	got := ruletest.Violations(t, rule.FileMatchesUnit(), nil, files)
	if !slices.Equal(got, want) {
		t.Errorf("violations = %q\nwant %q", got, want)
	}
}

// Go gives a meaning to the last word of a file name, and to doc.go, so the
// snake case of some units names a file it does not build.
func TestFileMatchesUnitProposesNamesGoBuilds(t *testing.T) {
	t.Parallel()

	const (
		abTest, renderJS = "package job\n\ntype ABTest struct{}\n", "package job\n\nfunc RenderJS() {}\n"
		docType, docFunc = "package job\n\ntype Doc struct{}\n", "package job\n\nfunc Doc() {}\n"
	)

	files := map[string]string{
		"internal/a/abtest.go":             abTest,
		"internal/a/abtest_test.go":        "package job\n",
		"internal/a/renderjs.go":           renderJS,
		"internal/a/doc_type.go":           docType,
		"internal/b/doc_function.go":       docFunc,
		"internal/b/doc_linux.go":          docFunc,
		"internal/b/ab_test_linux.go":      abTest,
		"internal/b/abtest_linux.go":       abTest,
		"internal/b/render_js_linux.go":    renderJS,
		"internal/b/foo_linux_server.go":   "package job\n\ntype FooLinuxServer struct{}\n",
		"internal/b/windows.go":            "package job\n\ntype Windows struct{}\n",
		"internal/b/test.go":               "package job\n\ntype Test struct{}\n",
		"internal/b/renderjs_draw.go":      "package job\n\nfunc (r RenderJS) Draw() {}\n",
		"internal/b/render_js_draw.go":     "package job\n\nfunc (r RenderJS) Draw() {}\n",
		"internal/wrong/render_js.go":      renderJS,
		"internal/wrong/foo_sparc.go":      "package job\n\ntype FooSparc struct{}\n",
		"internal/wrong/doc_function.go":   docType,
		"internal/wrong/manual.go":         docType,
		"internal/c/ipv4_range.go":         "package job\n\ntype IPv4Range struct{}\n",
		"internal/c/oauth2_flow.go":        "package job\n\ntype OAuth2Flow struct{}\n",
		"internal/d/i_pv4_range.go":        "package job\n\ntype IPv4Range struct{}\n",
		"internal/d/o_auth2_flow.go":       "package job\n\ntype OAuth2Flow struct{}\n",
		"internal/d/o_auth2_flow_text.go":  "package job\n\nfunc (f OAuth2Flow) Text() string { return \"\" }\n",
		"internal/wrong/address.go":        "package job\n\ntype IPv4Range struct{}\n",
		"internal/wrong/draw.go":           "package job\n\nfunc (r RenderJS) Draw() {}\n",
		"internal/wrong/linux_amd64_js.go": "package job\n\ntype LinuxAMD64JS struct{}\n",
	}
	want := []string{
		"internal/wrong/address.go: file declares type IPv4Range; name it ipv4_range.go",
		"internal/wrong/doc_function.go: file declares type Doc; name it doc_type.go",
		"internal/wrong/draw.go: file holds methods of RenderJS; name it renderjs_<topic>.go",
		"internal/wrong/foo_sparc.go: file declares type FooSparc; name it foosparc.go",
		"internal/wrong/linux_amd64_js.go: file declares type LinuxAMD64JS; name it linux_amd64js.go",
		"internal/wrong/manual.go: file declares type Doc; name it doc_type.go",
		"internal/wrong/render_js.go: file declares function RenderJS; name it renderjs.go",
	}

	if got := messages(t, rule.FileMatchesUnit(), files); !slices.Equal(got, want) {
		t.Errorf("violations = %q\nwant %q", got, want)
	}
}

// messages returns what checked says about files, one "path: message" each.
func messages(t *testing.T, checked rule.Rule, files map[string]string) []string {
	t.Helper()

	fsys := fstest.MapFS{"go.mod": {Data: []byte("module example.com/demo\n")}}
	for name, content := range files {
		fsys[name] = &fstest.MapFile{Data: []byte(content)}
	}

	module, err := source.Load(fsys, config.Default())
	if err != nil {
		t.Fatal(err)
	}

	in := rule.NewInput(module, config.Default())

	var said []string

	for _, file := range module.Files {
		for _, violation := range checked.Check(in, file) {
			said = append(said, file.Path+": "+violation.Message)
		}
	}

	return said
}
