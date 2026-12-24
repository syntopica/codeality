import 'package:analyzer/dart/ast/ast.dart';

import 'type_name.dart';

/// `Counter` for a class that extends `State<Counter>` or
/// `ConsumerState<Counter>`; every type argument, for a base state that takes
/// more than the widget. Empty for anything else.
Iterable<String> stateTargets(CompilationUnitMember member) {
  if (member is! ClassDeclaration) return const [];
  final superclass = member.extendsClause?.superclass;
  if (superclass == null || !superclass.name.lexeme.endsWith('State')) {
    return const [];
  }
  return (superclass.typeArguments?.arguments ?? const <TypeAnnotation>[])
      .map(typeName)
      .nonNulls;
}
