import 'package:analyzer/dart/ast/ast.dart';

/// Whether [member] declares top-level variables that are never reassigned.
/// `late final` and a lazily built collection count: their value is set once.
bool isConstantDeclaration(CompilationUnitMember member) =>
    member is TopLevelVariableDeclaration &&
    (member.variables.isConst || member.variables.isFinal);
