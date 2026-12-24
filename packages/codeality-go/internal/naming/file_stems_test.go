package naming_test

import (
	"go/build"
	"io"
	"slices"
	"strings"
	"testing"

	"github.com/syntopica/codeality/packages/codeality-go/internal/naming"
)

func TestFileStems(t *testing.T) {
	t.Parallel()

	cases := map[string][]string{
		"Lease":          {"lease"},
		"ABTest":         {"abtest", "ab_test"},
		"RenderJS":       {"renderjs", "render_js"},
		"FooSparc":       {"foosparc", "foo_sparc"},
		"BuildLinuxARM":  {"build_linuxarm", "build_linux_arm"},
		"LinuxARM":       {"linuxarm", "linux_arm"},
		"TestTest":       {"testtest", "test_test"},
		"FooLinuxServer": {"foo_linux_server"},
		"RunUnix":        {"run_unix"},
		"Windows":        {"windows"},
		"test":           {"test"},
		"IPv4Range":      {"ipv4_range", "i_pv4_range"},
		"OAuthTest":      {"oauthtest", "oauth_test", "o_authtest", "o_auth_test"},
		"_hidden":        {"hidden", "_hidden"},
	}

	for name, want := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			if got := naming.FileStems(name); !slices.Equal(got, want) {
				t.Errorf("FileStems(%q) = %q, want %q", name, got, want)
			}

			// A platform nobody targets, so a name bound to any is left out.
			target := build.Context{GOOS: "none", GOARCH: "none", OpenFile: func(string) (io.ReadCloser, error) {
				return io.NopCloser(strings.NewReader("package a\n")), nil
			}}

			built, err := target.MatchFile("", want[0]+".go")
			if err != nil || !built || strings.HasSuffix(want[0], "_test") {
				t.Errorf("Go does not build the proposed %s.go everywhere: %v", want[0], err)
			}
		})
	}
}
