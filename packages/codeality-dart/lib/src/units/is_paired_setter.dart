import 'package:analyzer/dart/ast/ast.dart';

/// Whether [member] is a top-level setter whose getter is among [members]. The
/// two are one property, so the setter joins the unit of the getter. A second
/// setter of that name is an error in the file and stays visible.
bool isPairedSetter(
  CompilationUnitMember member,
  List<CompilationUnitMember> members,
) {
  if (member is! FunctionDeclaration || !member.isSetter) return false;
  Iterable<FunctionDeclaration> sameName(
    bool Function(FunctionDeclaration) kind,
  ) => members.whereType<FunctionDeclaration>().where(
    (other) => other.name.lexeme == member.name.lexeme && kind(other),
  );
  return sameName((other) => other.isGetter).isNotEmpty &&
      identical(sameName((other) => other.isSetter).first, member);
}
