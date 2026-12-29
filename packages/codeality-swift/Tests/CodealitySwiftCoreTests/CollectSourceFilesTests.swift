import Testing

@testable import CodealitySwiftCore

@Suite struct CollectSourceFilesTests {
  @Test func anXcodeGroupYieldsOnlySwiftFiles() throws {
    let fixture = Fixture()
    fixture.config("roots: [Runner]\ntest-roots: [RunnerTests]\n")
    fixture.write("Runner/AppDelegate.swift", "")
    fixture.write("Runner/Info.plist", "<plist/>")
    fixture.write("Runner/Assets.xcassets/Contents.json", "{}")
    fixture.write("Runner/Views/Beat.swift", "")
    fixture.write("Runner/.build/Junk.swift", "")
    fixture.write("RunnerTests/BeatTests.swift", "")
    var warnings: [String] = []
    let files = collectSourceFiles(
      root: fixture.root, config: try loadConfig(projectRoot: fixture.root)
    ) { warnings.append($0) }
    #expect(
      files == [
        "Runner/AppDelegate.swift", "Runner/Views/Beat.swift", "RunnerTests/BeatTests.swift",
      ])
    #expect(warnings.isEmpty)
  }

  @Test func aBuildFolderInsideARootIsScanned() throws {
    let fixture = Fixture()
    fixture.config("roots: [Sources]\n")
    fixture.write("Sources/App/build/Step.swift", "")
    fixture.write("build/Output.swift", "")
    let files = collectSourceFiles(
      root: fixture.root, config: try loadConfig(projectRoot: fixture.root)
    ) { _ in }
    #expect(files == ["Sources/App/build/Step.swift"])
  }

  @Test func aMissingRootIsAWarning() throws {
    let fixture = Fixture()
    fixture.config("roots: [Sources]\n")
    var warnings: [String] = []
    let files = collectSourceFiles(
      root: fixture.root, config: try loadConfig(projectRoot: fixture.root)
    ) { warnings.append($0) }
    #expect(files.isEmpty)
    #expect(warnings == ["root Sources does not exist"])
  }

  @Test func rootsAreSpelledWithoutDotSegments() throws {
    for roots in ["[.]", "[./]", "[./Sources/]"] {
      let fixture = Fixture()
      fixture.config("roots: \(roots)\nexclude: [\"Sources/Vendor/**\"]\n")
      fixture.write("Sources/A.swift", "struct A {}\n")
      fixture.write("Sources/Vendor/V.swift", "struct V {}\nstruct W {}\n")
      let config = try loadConfig(projectRoot: fixture.root)
      let files = collectSourceFiles(root: fixture.root, config: config) { _ in }
      #expect(files == ["Sources/A.swift", "Sources/Vendor/V.swift"], "\(roots)")
      let result = try checkProject(projectRoot: fixture.root, config: config, only: ["Sources"])
      #expect(result.findings.isEmpty, "\(roots)")
      #expect(result.scannedFiles == 2, "\(roots)")
    }
  }
}
