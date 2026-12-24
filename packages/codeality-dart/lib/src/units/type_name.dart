import 'package:analyzer/dart/ast/ast.dart';

/// The written name of [type] without prefix or type arguments, or null for
/// a function or record type.
String? typeName(TypeAnnotation type) =>
    type is NamedType ? type.name.lexeme : null;
