/// Typed reads of dotted keys, each failing with a ConfigError naming the
/// key when the value has the wrong shape.
struct ConfigReader {
  let document: [String: Any]

  func value(_ key: String) -> Any? {
    var current: Any? = document
    for part in key.split(separator: ".") {
      current = (current as? [String: Any])?[String(part)]
    }
    return current
  }

  func integer(_ key: String, _ fallback: Int) throws -> Int {
    guard let raw = value(key) else { return fallback }
    guard let number = raw as? Int else { throw ConfigError("\(key) must be an integer") }
    return number
  }

  func optionalPositiveInteger(_ key: String) throws -> Int? {
    guard value(key) != nil else { return nil }
    let number = try integer(key, 0)
    guard number >= 1 else { throw ConfigError("\(key) must be at least 1") }
    return number
  }

  func optionalPercentage(_ key: String) throws -> Double? {
    guard let raw = value(key) else { return nil }
    guard let number = raw as? Double ?? (raw as? Int).map(Double.init) else {
      throw ConfigError("\(key) must be a number")
    }
    guard (0...100).contains(number) else {
      throw ConfigError("\(key) must be between 0 and 100")
    }
    return number
  }

  func strings(_ key: String, _ fallback: [String]) throws -> [String] {
    guard let raw = value(key) else { return fallback }
    guard let list = raw as? [Any], let strings = list as? [String] else {
      throw ConfigError("\(key) must be a list of strings")
    }
    return strings
  }
}
