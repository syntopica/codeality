import Foundation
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
    let files = try collectSourceFiles(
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
    let files = try collectSourceFiles(
      root: fixture.root, config: try loadConfig(projectRoot: fixture.root)
    ) { _ in }
    #expect(files == ["Sources/App/build/Step.swift"])
  }

  @Test func aMissingRootIsAWarning() throws {
    let fixture = Fixture()
    fixture.config("roots: [Sources]\n")
    var warnings: [String] = []
    let files = try collectSourceFiles(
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
      let files = try collectSourceFiles(root: fixture.root, config: config) { _ in }
      #expect(files == ["Sources/A.swift", "Sources/Vendor/V.swift"], "\(roots)")
      let result = try checkProject(projectRoot: fixture.root, config: config, only: ["Sources"])
      #expect(result.findings.isEmpty, "\(roots)")
      #expect(result.scannedFiles == 2, "\(roots)")
    }
  }

  @Test func hiddenDirectoriesAreSkippedUnlessNamedAsARoot() throws {
    let fixture = Fixture()
    fixture.config("roots: [.]\n")
    fixture.write("A.swift", "")
    fixture.write(".codeality-swift/Tool.swift", "")
    fixture.write("Sources/.cache/C.swift", "")
    let config = try loadConfig(projectRoot: fixture.root)
    #expect(try collectSourceFiles(root: fixture.root, config: config) { _ in } == ["A.swift"])
    fixture.config("roots: [.codeality-swift]\n")
    let hidden = try loadConfig(projectRoot: fixture.root)
    #expect(
      try collectSourceFiles(root: fixture.root, config: hidden) { _ in }
        == [".codeality-swift/Tool.swift"])
  }

  @Test func linkedFilesAndRootsAreReadButLinkedDirectoriesAreOnlyNamed() throws {
    let fixture = Fixture()
    fixture.config("roots: [Linked]\n")
    fixture.write("Real/A.swift", "")
    fixture.write("Other/B.swift", "")
    for (link, target) in [
      ("Linked", "Real"), ("Real/B.swift", "../Other/B.swift"), ("Real/Loop", ".."),
    ] {
      try FileManager.default.createSymbolicLink(
        atPath: fixture.root + "/" + link, withDestinationPath: target)
    }
    var warnings: [String] = []
    let files = try collectSourceFiles(
      root: fixture.root, config: try loadConfig(projectRoot: fixture.root)
    ) { warnings.append($0) }
    #expect(files == ["Linked/A.swift", "Linked/B.swift"])
    #expect(warnings == ["linked directory Linked/Loop not followed"])
  }

  // Root reads a folder whatever its mode says, as in the CI container.
  @Test(.enabled(if: getuid() != 0), arguments: [0o000, 0o600])
  func anUnreadableDirectoryExitsThree(mode: Int) throws {
    let fixture = Fixture()
    fixture.config("roots: [Sources]\n")
    fixture.write("Sources/Private/A.swift", "struct A {}\nstruct B {}\n")
    let folder = fixture.root + "/Sources/Private"
    try FileManager.default.setAttributes([.posixPermissions: mode], ofItemAtPath: folder)
    defer {
      try? FileManager.default.setAttributes([.posixPermissions: 0o755], ofItemAtPath: folder)
    }
    let result = try runBinary(["check", "--project", fixture.root])
    #expect(result.status == 3)
    #expect(result.stderr.contains("Sources/Private"))
  }
}
