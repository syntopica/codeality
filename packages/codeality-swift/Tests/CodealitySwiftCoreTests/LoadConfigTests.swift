import Testing

@testable import CodealitySwiftCore

@Suite struct LoadConfigTests {
  @Test func readsRootsAndDefaults() throws {
    let fixture = Fixture()
    fixture.config("schema-version: 1\nroots: [Sources]\n")
    let config = try loadConfig(projectRoot: fixture.root)
    #expect(config.roots == ["Sources"])
    #expect(config.testRoots == [])
    #expect(config.maxFileLines == 150)
    #expect(config.testMaxFileLines == 300)
    #expect(config.generated.contains("**/GeneratedPluginRegistrant.*"))
  }

  @Test func anUnknownKeyIsAConfigError() {
    let fixture = Fixture()
    fixture.config("roots: [Sources]\nroot: [Typo]\n")
    #expect(throws: ConfigError.self) { try loadConfig(projectRoot: fixture.root) }
  }

  @Test func missingRootsIsAConfigError() {
    let fixture = Fixture()
    fixture.config("schema-version: 1\n")
    #expect(throws: ConfigError.self) { try loadConfig(projectRoot: fixture.root) }
  }

  @Test func aMissingFileIsAConfigError() {
    let fixture = Fixture()
    #expect(throws: ConfigError.self) { try loadConfig(projectRoot: fixture.root) }
  }

  @Test func anotherSchemaVersionIsAConfigError() {
    let fixture = Fixture()
    fixture.config("schema-version: 2\nroots: [Sources]\n")
    #expect(throws: ConfigError.self) { try loadConfig(projectRoot: fixture.root) }
  }

  @Test(arguments: [
    "limits: 50", "limits: []", "duplicates: 3", "roles: [Sources/App.swift]",
    "duplicates: {min-tokens: 0}", "limits: {max-file-lines: -5}",
    "limits: {test-max-file-lines: 0}", "duplicates: {threshold: 101}",
    "duplicates: {threshold: -1}",
  ])
  func aWrongShapeOrRangeIsAConfigError(_ line: String) {
    let fixture = Fixture()
    fixture.config("roots: [Sources]\n\(line)\n")
    #expect(throws: ConfigError.self) { try loadConfig(projectRoot: fixture.root) }
  }

  @Test(arguments: ["limits:", "roles:", "duplicates:", "duplicates: {threshold: 0}"])
  func anEmptySectionAndAZeroThresholdAreValid(_ line: String) throws {
    let fixture = Fixture()
    fixture.config("roots: [Sources]\n\(line)\n")
    #expect(try loadConfig(projectRoot: fixture.root).maxFileLines == 150)
  }
}
