import Foundation
import Testing

@testable import CodealitySwiftCore

@Suite struct CLITests {
  @Test func versionPrintsTheToolAndVersion() throws {
    let result = try runBinary(["--version"])
    #expect(result.status == 0)
    #expect(
      result.stdout.trimmingCharacters(in: .whitespacesAndNewlines)
        == "codeality-swift \(packageVersion)")
  }

  @Test func unknownSubcommandIsAConfigurationError() throws {
    let result = try runBinary(["nonsense"])
    #expect(result.status == 2)
    #expect(!result.stderr.isEmpty)
  }

  // A file in the way of a directory stops the write for any user, root too.
  @Test func aFailedWriteExitsThreeAndNamesTheFile() throws {
    let fixture = Fixture()
    fixture.config("roots: [Sources]\n")
    fixture.write("Sources/A.swift", "struct A {}\n")
    fixture.write(".github", "")
    let initialised = try runBinary(["init", "--project", fixture.root, "--ci", "--apply"])
    #expect(initialised.status == 3)
    #expect(initialised.stderr.contains("infrastructure error: "))
    #expect(initialised.stderr.contains(".github"))
    try FileManager.default.createDirectory(
      atPath: fixture.root + "/.codeality-swift-baseline.json", withIntermediateDirectories: false)
    let recorded = try runBinary([
      "baseline", "create", "--project", fixture.root, "--sections", "structure",
    ])
    #expect(recorded.status == 3)
    #expect(recorded.stderr.contains(".codeality-swift-baseline.json"))
  }

  @Test func findingsExitOneAndHelpExitsZero() throws {
    let fixture = Fixture()
    fixture.config("roots: [Sources]\n")
    fixture.write("Sources/A.swift", "struct A {}\nstruct B {}\n")
    #expect(try runBinary(["check", "--project", fixture.root]).status == 1)
    #expect(try runBinary(["check", "--format", "xml"]).status == 2)
    #expect(try runBinary(["--help"]).status == 0)
    #expect(try runBinary(["help", "check"]).status == 0)
  }

  @Test(arguments: ["create", "update"])
  func anUnknownBaselineSectionExitsTwoAndWritesNothing(_ command: String) throws {
    let fixture = Fixture()
    fixture.config("roots: [Sources]\n")
    fixture.write("Sources/A.swift", "struct A {}\n")
    let result = try runBinary([
      "baseline", command, "--project", fixture.root, "--sections", "structure", "structre",
    ])
    #expect(result.status == 2)
    #expect(result.stderr.contains("structre"))
    #expect(
      !FileManager.default.fileExists(atPath: fixture.root + "/.codeality-swift-baseline.json"))
  }
}
