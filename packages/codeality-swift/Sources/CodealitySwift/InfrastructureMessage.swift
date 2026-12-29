import Foundation

/// What to say about an [error] no command expected, naming the file when
/// the error carries one.
func infrastructureMessage(_ error: any Error) -> String {
  let details = error as NSError
  guard let path = details.userInfo[NSFilePathErrorKey] as? String else { return "\(error)" }
  return "\(path): \(details.localizedDescription)"
}
