import SwiftSyntax

/// The name components of an extended type, generic arguments dropped:
/// `Array<Beat>` is `[Array]`, `Foo.Bar` is `[Foo, Bar]`. A sugared type such
/// as `[Int]` is one component.
func extendedTypeComponents(_ type: TypeSyntax) -> [String] {
  if let member = type.as(MemberTypeSyntax.self) {
    return extendedTypeComponents(member.baseType) + [declaredName(member.name)]
  }
  if let plain = type.as(IdentifierTypeSyntax.self) { return [declaredName(plain.name)] }
  return [type.trimmedDescription]
}
