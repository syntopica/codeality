package naming

// knownOS lists the GOOS values the go command reads as a file suffix, also
// the ones it no longer or does not yet build for: internal/syslist in its
// source. "unix" is a build tag and not one of them.
func knownOS() []string {
	return []string{
		"aix", "android", "darwin", "dragonfly", "freebsd", "hurd", "illumos", "ios", "js", "linux",
		"nacl", "netbsd", "openbsd", "plan9", "solaris", "wasip1", "windows", "zos",
	}
}
