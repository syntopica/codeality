import 'package:analyzer/dart/ast/ast.dart';

import 'type_name.dart';

/// The written names of the direct supertypes of [member], from every clause
/// that makes it a subtype.
Iterable<String> supertypeNames(CompilationUnitMember member) =>
    switch (member) {
      ClassDeclaration() => [
        ?member.extendsClause?.superclass,
        ...?member.implementsClause?.interfaces,
      ],
      ClassTypeAlias() => [
        member.superclass,
        ...?member.implementsClause?.interfaces,
      ],
      EnumDeclaration() => [...?member.implementsClause?.interfaces],
      MixinDeclaration() => [
        ...?member.onClause?.superclassConstraints,
        ...?member.implementsClause?.interfaces,
      ],
      _ => const <NamedType>[],
    }.map(typeName).nonNulls;
